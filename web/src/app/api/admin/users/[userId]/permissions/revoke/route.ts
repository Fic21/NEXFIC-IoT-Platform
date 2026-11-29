
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin, type PermissionCode } from "@/lib/permissions";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

const permissionCodes: PermissionCode[] = [
  "devices.read",
  "devices.create",
  "devices.update",
  "devices.delete",
  "devices.control",
  "users.read",
  "users.manage_permissions",
  "system.settings",
];

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const admin = await requireAdmin();
    const { userId } = await context.params;

    const body = await request.json();
    const code = body?.code;

    if (
      typeof code !== "string" ||
      !permissionCodes.includes(code as PermissionCode)
    ) {
      return NextResponse.json(
        { message: "Kode permission tidak valid." },
        { status: 400 }
      );
    }

    const result = await db.transaction(async (tx) => {
      const targetUser = await tx.orm.public.Users
        .where({ id: userId })
        .select("id")
        .first();

      if (!targetUser) {
        throw new Error("USER_NOT_FOUND");
      }

      const permission = await tx.orm.public.Permissions
        .where({ code })
        .select("id", "code", "name")
        .first();

      if (!permission) {
        throw new Error("PERMISSION_NOT_FOUND");
      }

      const existing = await tx.orm.public.UserPermissions
        .where({
          userId,
          permissionId: permission.id,
        })
        .select("userId")
        .first();

      if (!existing) {
        return {
          revoked: false,
          permission,
        };
      }

      await tx.orm.public.UserPermissions
        .where({
          userId,
          permissionId: permission.id,
        })
        .delete();

      await tx.orm.public.PermissionAuditLogs.create({
        actorUserId: admin.userId,
        targetUserId: userId,
        permissionCode: permission.code,
        action: "REVOKE",
      });

      return {
        revoked: true,
        permission,
      };
    });

    return NextResponse.json({
      success: true,
      message: result.revoked
        ? "Permission berhasil dicabut."
        : "User tidak memiliki permission tersebut.",
      data: result.permission,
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

      if (error.message === "USER_NOT_FOUND") {
        return NextResponse.json(
          { message: "User tidak ditemukan." },
          { status: 404 }
        );
      }

      if (error.message === "PERMISSION_NOT_FOUND") {
        return NextResponse.json(
          { message: "Permission belum tersedia di database." },
          { status: 404 }
        );
      }
    }

    console.error("Revoke permission error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
