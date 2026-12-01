import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requirePermission } from "@/lib/permissions";

type RouteContext = {
  params: Promise<{ deviceId: string }>;
};

type DeviceInput = {
  name?: unknown;
  deviceKey?: unknown;
  deviceType?: unknown;
  manufacturer?: unknown;
  model?: unknown;
  location?: unknown;
  description?: unknown;
};

function errorResponse(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "UNAUTHENTICATED") {
      return NextResponse.json(
        { success: false, message: "Silakan login terlebih dahulu." },
        { status: 401 },
      );
    }

    if (error.message === "FORBIDDEN") {
      return NextResponse.json(
        { success: false, message: "Kamu tidak memiliki izin untuk tindakan ini." },
        { status: 403 },
      );
    }
  }

  console.error("Admin device API error:", error);

  return NextResponse.json(
    { success: false, message: "Terjadi kesalahan pada server." },
    { status: 500 },
  );
}

function isValidId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function optionalString(value: unknown) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function PUT(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    await requirePermission("devices.update");

    const { deviceId } = await context.params;

    if (!isValidId(deviceId)) {
      return NextResponse.json(
        { success: false, message: "ID perangkat tidak valid." },
        { status: 400 },
      );
    }

    const body = (await request.json()) as DeviceInput;

    const name = optionalString(body.name);
    const deviceKey = optionalString(body.deviceKey);
    const deviceType = optionalString(body.deviceType);

    if (!name || !deviceKey || !deviceType) {
      return NextResponse.json(
        {
          success: false,
          message: "Nama perangkat, Device ID, dan tipe perangkat wajib diisi.",
        },
        { status: 400 },
      );
    }

    if (name.length > 120 || deviceKey.length > 100 || deviceType.length > 80) {
      return NextResponse.json(
        { success: false, message: "Ada kolom yang melebihi batas karakter." },
        { status: 400 },
      );
    }

    const existingDevice = await db.orm.public.Devices
      .where({ id: deviceId })
      .select("id")
      .first();

    if (!existingDevice) {
      return NextResponse.json(
        { success: false, message: "Perangkat tidak ditemukan." },
        { status: 404 },
      );
    }

    const duplicateDevice = await db.orm.public.Devices
      .where({ deviceKey })
      .select("id")
      .first();

    if (
      duplicateDevice &&
      "id" in duplicateDevice &&
      duplicateDevice.id !== deviceId
    ) {
      return NextResponse.json(
        { success: false, message: "Device ID sudah digunakan perangkat lain." },
        { status: 409 },
      );
    }

    await db.orm.public.Devices
      .where({ id: deviceId })
      .update({
        name,
        deviceKey,
        deviceType,
        manufacturer: optionalString(body.manufacturer),
        model: optionalString(body.model),
        location: optionalString(body.location),
        description: optionalString(body.description),
        updatedAt: new Date(),
      });

    return NextResponse.json({
      success: true,
      message: "Informasi perangkat berhasil diperbarui.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
) {
  try {
    await requirePermission("devices.delete");

    const { deviceId } = await context.params;

    if (!isValidId(deviceId)) {
      return NextResponse.json(
        { success: false, message: "ID perangkat tidak valid." },
        { status: 400 },
      );
    }

    const existingDevice = await db.orm.public.Devices
      .where({ id: deviceId })
      .select("id", "name")
      .first();

    if (!existingDevice) {
      return NextResponse.json(
        { success: false, message: "Perangkat tidak ditemukan." },
        { status: 404 },
      );
    }

    await db.orm.public.Devices
      .where({ id: deviceId })
      .delete();

    return NextResponse.json({
      success: true,
      message: "Perangkat berhasil dihapus.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}