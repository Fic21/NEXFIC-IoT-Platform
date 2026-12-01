
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/permissions";
import { db } from "@/prisma/db";
import { getDeviceById } from "@/lib/monitoring/queries";

type RouteContext = {
  params: Promise<{ deviceId: string }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext,
) {
  try {
    await requireAdmin();

    const { deviceId } = await params;
    const { searchParams } = new URL(request.url);

    const parameterId = searchParams.get("parameterId");
    const start = searchParams.get("start");
    const end = searchParams.get("end");

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        deviceId,
      )
    ) {
      return NextResponse.json(
        { success: false, message: "ID perangkat tidak valid." },
        { status: 400 },
      );
    }

    if (!parameterId) {
      return NextResponse.json(
        { success: false, message: "Parameter wajib dipilih." },
        { status: 400 },
      );
    }

    const device = await getDeviceById(deviceId);

    if (!device) {
      return NextResponse.json(
        { success: false, message: "Perangkat tidak ditemukan." },
        { status: 404 },
      );
    }

    const parameter = await db.orm.public.DeviceParameters
      .where({
        id: parameterId,
        deviceId,
        enabled: true,
      })
      .select(
        "id",
        "code",
        "name",
        "unit",
        "dataType",
      )
      .first();

    if (!parameter) {
      return NextResponse.json(
        { success: false, message: "Parameter tidak ditemukan." },
        { status: 404 },
      );
    }

    const rows = await db.orm.public.DeviceTelemetry
      .where({
        deviceId,
        parameterId,
      })
      .orderBy((row) => row.recordedAt.desc())
      .select(
        "recordedAt",
        "numericValue",
        "quality",
      )
      .all();

    const startTime = start ? new Date(start).getTime() : null;
    const endTime = end ? new Date(end).getTime() : null;

    if (
      (startTime !== null && !Number.isFinite(startTime)) ||
      (endTime !== null && !Number.isFinite(endTime))
    ) {
      return NextResponse.json(
        { success: false, message: "Rentang tanggal tidak valid." },
        { status: 400 },
      );
    }

    const points = rows
      .filter((row) => {
        if (row.numericValue === null) return false;

        const timestamp = new Date(row.recordedAt).getTime();

        if (startTime !== null && timestamp < startTime) return false;
        if (endTime !== null && timestamp > endTime) return false;

        return true;
      })
      .slice(0, 500)
      .reverse()
      .map((row) => ({
        recordedAt: row.recordedAt,
        value: Number(row.numericValue),
        quality: row.quality,
      }));

    return NextResponse.json(
      {
        success: true,
        data: {
          parameter,
          points,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHENTICATED") {
        return NextResponse.json(
          { success: false, message: "Silakan login terlebih dahulu." },
          { status: 401 },
        );
      }

      if (error.message === "FORBIDDEN") {
        return NextResponse.json(
          { success: false, message: "Akses ditolak." },
          { status: 403 },
        );
      }
    }

    console.error("Device history error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil histori parameter." },
      { status: 500 },
    );
  }
}
