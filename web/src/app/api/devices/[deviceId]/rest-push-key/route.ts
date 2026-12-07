
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requirePermission } from "@/lib/permissions";
import {
  decryptConnectionSecret,
  type EncryptedSecret,
} from "@/lib/connection-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ deviceId: string }> },
) {
  try {
    const user = await requirePermission("devices.update");
    const { deviceId } = await context.params;

    if (!deviceId) {
      return NextResponse.json(
        { success: false, message: "Device ID wajib diberikan." },
        { status: 400 },
      );
    }

    // Hanya pemilik device yang dapat mengambil API Key.
    const device = await db.orm.public.Devices
      .where({
        id: deviceId,
        ownerUserId: user.userId,
      })
      .select("id")
      .first();

    if (!device) {
      return NextResponse.json(
        { success: false, message: "Perangkat tidak ditemukan atau akses ditolak." },
        { status: 404 },
      );
    }

    const connection = await db.orm.public.DeviceConnections
      .where({
        deviceId,
        protocol: "http_push",
        enabled: true,
        deletedAt: null,
      })
      .select("id")
      .first();

    if (!connection) {
      return NextResponse.json(
        { success: false, message: "Koneksi REST Push aktif tidak ditemukan." },
        { status: 404 },
      );
    }

    const secret = await db.orm.public.ConnectionSecrets
      .where({
        connectionId: connection.id,
        secretType: "rest_push_api_key",
      })
      .select(
        "ciphertext",
        "nonce",
        "authenticationTag",
        "keyVersion",
      )
      .first();

    if (!secret) {
      return NextResponse.json(
        { success: false, message: "API Key tidak ditemukan." },
        { status: 404 },
      );
    }

    const apiKey = decryptConnectionSecret(
      secret as EncryptedSecret,
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          apiKey,
          ingestPath: "/api/rest-push/ingest",
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      },
    );
  } catch (error) {
    console.error("[GET_REST_PUSH_KEY]", error);

    const unauthorized =
      error instanceof Error &&
      error.message === "UNAUTHORIZED";

    return NextResponse.json(
      {
        success: false,
        message: unauthorized
          ? "Anda tidak memiliki izin."
          : "Gagal mengambil API Key.",
      },
      { status: unauthorized ? 403 : 500 },
    );
  }
}
