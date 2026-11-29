
import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin } from "@/lib/permissions";

export async function GET() {
  try {
    await requireAdmin();

    const [users, devices, activities, permissionAudits] =
      await Promise.all([
        db.orm.public.Users
          .select("id", "name", "email", "role", "createdAt")
          .all(),

        db.orm.public.Devices
          .select(
            "id",
            "name",
            "deviceKey",
            "deviceType",
            "status",
            "ownerUserId",
            "createdAt"
          )
          .all(),

        db.orm.public.UserActivityLogs
          .select(
            "id",
            "userId",
            "action",
            "description",
            "ipAddress",
            "createdAt"
          )
          .orderBy((activity) => activity.createdAt.desc())
          .all(),

        db.orm.public.PermissionAuditLogs
          .select(
            "id",
            "actorUserId",
            "targetUserId",
            "permissionCode",
            "action",
            "createdAt"
          )
          .orderBy((audit) => audit.createdAt.desc())
          .all(),
      ]);

    const now = Date.now();
    const last24Hours = now - 24 * 60 * 60 * 1000;

    const onlineDevices = devices.filter(
      (device) => device.status.toLowerCase() === "online"
    ).length;

    const offlineDevices = devices.filter(
      (device) => device.status.toLowerCase() === "offline"
    ).length;

    const recentActivities = activities
      .filter(
        (activity) =>
          new Date(activity.createdAt).getTime() >= last24Hours
      );

    const roleSummary = users.reduce<Record<string, number>>(
      (summary, user) => {
        const role = user.role.toLowerCase();
        summary[role] = (summary[role] || 0) + 1;
        return summary;
      },
      {}
    );

    return NextResponse.json({
      success: true,
      data: {
        overview: {
          totalUsers: users.length,
          totalDevices: devices.length,
          onlineDevices,
          offlineDevices,
          otherDeviceStatuses:
            devices.length - onlineDevices - offlineDevices,
          activitiesLast24Hours: recentActivities.length,
          totalActivities: activities.length,
          totalPermissionChanges: permissionAudits.length,
        },

        users: {
          total: users.length,
          byRole: roleSummary,
          recent: [...users]
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .slice(0, 5),
        },

        devices: {
          total: devices.length,
          online: onlineDevices,
          offline: offlineDevices,
          recent: [...devices]
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime()
            )
            .slice(0, 5),
        },

        activities: {
          total: activities.length,
          last24Hours: recentActivities.length,
          recent: activities.slice(0, 10),
        },

        permissionAudits: {
          total: permissionAudits.length,
          recent: permissionAudits.slice(0, 10),
        },

        generatedAt: new Date().toISOString(),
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

    console.error("Admin overview error:", error);

    return NextResponse.json(
      { message: "Gagal mengambil data Admin Overview." },
      { status: 500 }
    );
  }
}
