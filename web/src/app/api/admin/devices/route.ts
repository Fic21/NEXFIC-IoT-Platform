import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/permissions";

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
        "updatedAt"
      )
      .orderBy((device) => device.createdAt.desc())
      .all();

    return NextResponse.json({
      success: true,
      data: devices,
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "UNAUTHENTICATED") {
        return NextResponse.json(
          { message: "Silakan login terlebih dahulu." },
          { status: 401 }
        );
      }

      if (error.message === "FORBIDDEN") {
        return NextResponse.json(
          { message: "Akses hanya untuk administrator." },
          { status: 403 }
        );
      }
    }

    console.error("Get admin devices error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}