
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/permissions";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    await requireAdmin();

    const { userId } = await context.params;

    const user = await db.orm.public.Users
      .where({ id: userId })
      .select("id", "name", "email", "role")
      .first();

    if (!user) {
      return NextResponse.json(
        { message: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    const assignments = await db.orm.public.UserPermissions
      .where({ userId })
      .select("permissionId", "grantedBy", "grantedAt")
      .all();

    const permissions = await Promise.all(
      assignments.map(async (assignment) => {
        const permission = await db.orm.public.Permissions
          .where({ id: assignment.permissionId })
          .select("id", "code", "name", "description")
          .first();

        if (!permission) {
          return null;
        }

        return {
          ...permission,
          granted_by: assignment.grantedBy,
          granted_at: assignment.grantedAt,
        };
      })
    );

    return NextResponse.json({
      success: true,
      user,
      permissions: permissions.filter(Boolean),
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

    console.error("Get user permissions error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
