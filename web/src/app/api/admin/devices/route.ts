
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/permissions";

export const runtime = "nodejs";

function resolveDeviceStatus(
  protocol: string | null | undefined,
  connectionStatus: string | null | undefined,
  deviceStatus: string | null | undefined,
): string {
  if (protocol?.toLowerCase() === "rest") {
    const status = connectionStatus?.toLowerCase();

    if (status === "online" || status === "connected") {
      return "online";
    }

    if (
      status === "offline" ||
      status === "disconnected" ||
      status === "error" ||
      status === "failed"
    ) {
      return "offline";
    }

    return "unknown";
  }

  return deviceStatus || "unknown";
}

export async function GET() {
  try {
    await requireAdmin();

    const devices = await db.orm.public.Devices
      .select(
        "id",
        "name",
        "deviceKey",
        "deviceType",
        "manufacturer",
        "model",
        "location",
        "description",
        "status",
        "ownerUserId",
        "createdAt",
        "updatedAt",
      )
      .orderBy((device) => device.createdAt.desc())
      .all();

    const connections = await db.orm.public.DeviceConnections
      .where({
        enabled: true,
        deletedAt: null,
      })
      .select(
        "id",
        "deviceId",
        "protocol",
        "connectionStatus",
        "lastConnectedAt",
        "lastAttemptAt",
        "lastError",
        "retryCount",
      )
      .all();

    const connectionByDevice = new Map<
      string,
      (typeof connections)[number]
    >();

    for (const connection of connections) {
      if (!connectionByDevice.has(connection.deviceId)) {
        connectionByDevice.set(connection.deviceId, connection);
      }
    }

    const result = devices.map((device) => {
      const connection = connectionByDevice.get(device.id);

      return {
        ...device,
        status: resolveDeviceStatus(
          connection?.protocol,
          connection?.connectionStatus,
          device.status,
        ),
        protocol: connection?.protocol ?? null,
        connectionStatus: connection?.connectionStatus ?? null,
        connectionId: connection?.id ?? null,
        lastConnectedAt: connection?.lastConnectedAt ?? null,
        lastAttemptAt: connection?.lastAttemptAt ?? null,
        lastError: connection?.lastError ?? null,
        retryCount: connection?.retryCount ?? null,
      };
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHENTICATED") {
        return NextResponse.json(
          { message: "Silakan login terlebih dahulu." },
          { status: 401 },
        );
      }

      if (error.message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Akses hanya untuk administrator." },
          { status: 403 },
        );
      }
    }

    console.error("Get admin devices error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 },
    );
  }
}
