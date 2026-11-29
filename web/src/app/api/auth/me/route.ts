
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/prisma/db";

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { message: "Belum login." },
        { status: 401 }
      );
    }

    const user = await db.orm.public.Users
      .where({ id: session.userId })
      .select("id", "name", "email", "role", "createdAt")
      .first();

    if (!user) {
      return NextResponse.json(
        { message: "Akun tidak ditemukan." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Session error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
