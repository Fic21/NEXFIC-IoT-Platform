
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/permissions";

export async function GET() {
  try {
    await requireAdmin();

    const permissions = await db.orm.public.Permissions
      .select("id", "code", "name", "description", "createdAt")
      .all();

    return NextResponse.json({
      success: true,
      data: permissions,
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

    console.error("Get permissions error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
