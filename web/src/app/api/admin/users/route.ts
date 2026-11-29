
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    const searchParams = request.nextUrl.searchParams;

    const search = (searchParams.get("search") || "")
      .trim()
      .toLowerCase();

    const role = (searchParams.get("role") || "all")
      .trim()
      .toLowerCase();

    const users = await db.orm.public.Users
      .select("id", "name", "email", "role", "createdAt")
      .orderBy((user) => user.createdAt.desc())
      .all();

    const filteredUsers = users.filter((user) => {
      const matchesSearch =
        !search ||
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);

      const matchesRole =
        role === "all" || user.role.toLowerCase() === role;

      return matchesSearch && matchesRole;
    });

    return NextResponse.json({
      success: true,
      data: filteredUsers,
      meta: {
        total: users.length,
        filtered: filteredUsers.length,
        search,
        role,
      },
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

    console.error("Get users error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
