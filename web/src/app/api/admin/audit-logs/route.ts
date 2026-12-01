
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

    const action = (searchParams.get("action") || "all")
      .trim()
      .toLowerCase();

    const page = Math.max(
      1,
      Number.parseInt(searchParams.get("page") || "1", 10) || 1
    );

    const limit = Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(searchParams.get("limit") || "10", 10) || 10
      )
    );

    const [logs, users] = await Promise.all([
      db.orm.public.PermissionAuditLogs
        .select(
          "id",
          "action",
          "permissionCode",
          "actorUserId",
          "targetUserId",
          "createdAt"
        )
        .orderBy((log) => log.createdAt.desc())
        .all(),

      db.orm.public.Users
        .select("id", "name", "email")
        .all(),
    ]);

    const userMap = new Map(
      users.map((user) => [user.id, user])
    );

    const enrichedLogs = logs.map((log) => ({
      ...log,
      actorUser: log.actorUserId
        ? userMap.get(log.actorUserId) ?? null
        : null,
      targetUser: log.targetUserId
        ? userMap.get(log.targetUserId) ?? null
        : null,
    }));

    const filteredLogs = enrichedLogs.filter((log) => {
      const matchesAction =
        action === "all" || log.action.toLowerCase() === action;

      const actorName = log.actorUser?.name || "";
      const actorEmail = log.actorUser?.email || "";
      const targetName = log.targetUser?.name || "";
      const targetEmail = log.targetUser?.email || "";

      const matchesSearch =
        !search ||
        log.permissionCode.toLowerCase().includes(search) ||
        log.action.toLowerCase().includes(search) ||
        actorName.toLowerCase().includes(search) ||
        actorEmail.toLowerCase().includes(search) ||
        targetName.toLowerCase().includes(search) ||
        targetEmail.toLowerCase().includes(search);

      return matchesAction && matchesSearch;
    });

    const total = filteredLogs.length;
    const totalPages = Math.ceil(total / limit);

    const paginatedLogs = filteredLogs.slice(
      (page - 1) * limit,
      page * limit
    );

    return NextResponse.json({
      success: true,
      data: paginatedLogs,
      meta: {
        total,
        page,
        limit,
        totalPages,
        search,
        action,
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

    console.error("Get audit logs error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
