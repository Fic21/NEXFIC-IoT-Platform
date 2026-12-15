import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAuth } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getAccess(deviceId: string) {
  const user = await requireAuth();
  const device = await db.orm.public.Devices
    .where({ id: deviceId })
    .select("id", "ownerUserId")
    .first();

  if (!device) return { response: NextResponse.json(
    { success: false, message: "Perangkat tidak ditemukan." }, { status: 404 }
  ) };

  if (user.role !== "admin" && device.ownerUserId !== user.userId) {
    return { response: NextResponse.json(
      { success: false, message: "Akses perangkat ditolak." }, { status: 403 }
    ) };
  }

  return { user };
}

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHENTICATED") {
    return NextResponse.json({ success: false, message: "Silakan login." }, { status: 401 });
  }
  if (message === "FORBIDDEN") {
    return NextResponse.json({ success: false, message: "Akses ditolak." }, { status: 403 });
  }
  console.error("Dashboard layout API:", error);
  return NextResponse.json({ success: false, message: "Gagal memproses layout." }, { status: 500 });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(deviceId)) {
      return NextResponse.json({ success: false, message: "ID perangkat tidak valid." }, { status: 400 });
    }

    const access = await getAccess(deviceId);
    if ("response" in access) return access.response;

    const layout = await db.orm.public.DashboardLayouts
      .where({ userId: access.user.userId, deviceId })
      .first();

    return NextResponse.json({ success: true, data: layout ?? null }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await context.params;
    if (!/^[0-9a-f-]{36}$/i.test(deviceId)) {
      return NextResponse.json({ success: false, message: "ID perangkat tidak valid." }, { status: 400 });
    }

    const access = await getAccess(deviceId);
    if ("response" in access) return access.response;

    const body = await request.json();
    const config = body?.layoutConfig;

    if (!config || typeof config !== "object" || Array.isArray(config)) {
      return NextResponse.json({ success: false, message: "layoutConfig harus berupa objek JSON." }, { status: 400 });
    }

    if (JSON.stringify(config).length > 262144) {
      return NextResponse.json({ success: false, message: "Ukuran layout maksimal 256 KB." }, { status: 413 });
    }

    const userId = access.user.userId;
    const name = typeof body.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 120)
      : "Default";

    const existing = await db.orm.public.DashboardLayouts
      .where({ userId, deviceId })
      .select("id")
      .first();

    let saved;
    if (existing) {
      saved = await db.orm.public.DashboardLayouts
        .where({ id: existing.id })
        .update({ name, layoutConfig: config, updatedAt: new Date() });
    } else {
      saved = await db.orm.public.DashboardLayouts.create({
        userId, deviceId, name, layoutConfig: config
      });
    }

    return NextResponse.json({ success: true, data: saved });
  } catch (error) {
    return errorResponse(error);
  }
}
