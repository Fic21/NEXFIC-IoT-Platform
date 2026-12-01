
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
        Number.parseInt(searchParams.get("limit") || "20", 10) || 20
      )
    );

    const [logs, users] = await Promise.all([
      db.orm.public.UserActivityLogs
        .select(
          "id",
          "userId",
          "action",
          "description",
          "ipAddress",
          "createdAt"
        )
        .orderBy((log) => log.createdAt.desc())
        .all(),

      db.orm.public.Users
        .select("id", "name", "email")
        .all(),
    ]);

    const userMap = new Map(
      users.map((user) => [
        user.id,
        {
          name: user.name,
          email: user.email,
        },
      ])
    );

    const activities = logs.map((log) => {
      const user = log.userId
        ? userMap.get(log.userId)
        : undefined;

      return {
        id: log.id,
        userId: log.userId,
        userName: user?.name || "Pengguna tidak tersedia",
        userEmail: user?.email || null,
        action: log.action,
        description: log.description,
        ipAddress: log.ipAddress,
        createdAt: log.createdAt,
      };
    });

    const filteredActivities = activities.filter((activity) => {
      const matchesSearch =
        !search ||
        activity.userName.toLowerCase().includes(search) ||
        (activity.userEmail || "").toLowerCase().includes(search) ||
        activity.action.toLowerCase().includes(search) ||
        (activity.description || "").toLowerCase().includes(search) ||
        (activity.ipAddress || "").toLowerCase().includes(search);

      const matchesAction =
        action === "all" ||
        activity.action.toLowerCase() === action;

      return matchesSearch && matchesAction;
    });

    const total = filteredActivities.length;
    const totalPages = Math.ceil(total / limit);
    const startIndex = (page - 1) * limit;

    const paginatedActivities = filteredActivities.slice(
      startIndex,
      startIndex + limit
    );

    return NextResponse.json({
      success: true,
      data: paginatedActivities,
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

    console.error("Get admin activities error:", error);

    return NextResponse.json(
      { message: "Terjadi kesalahan pada server." },
      { status: 500 }
    );
  }
}
