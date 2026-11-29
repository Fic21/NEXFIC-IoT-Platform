
import "server-only";

import { db } from "@/prisma/db";
import { getSession } from "@/lib/session";

export type PermissionCode =
  | "devices.read"
  | "devices.create"
  | "devices.update"
  | "devices.delete"
  | "devices.control"
  | "users.read"
  | "users.manage_permissions"
  | "system.settings";

export type AuthUser = {
  userId: string;
  email: string;
  role: string;
};

export async function requireAuth(): Promise<AuthUser> {
  const session = await getSession();

  if (!session) {
    throw new Error("UNAUTHENTICATED");
  }

  const user = await db.orm.public.Users
    .where({ id: session.userId })
    .select("id", "email", "role")
    .first();

  if (!user) {
    throw new Error("UNAUTHENTICATED");
  }

  return {
    userId: user.id,
    email: user.email,
    role: user.role,
  };
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();

  if (user.role !== "admin") {
    throw new Error("FORBIDDEN");
  }

  return user;
}

export async function hasPermission(
  userId: string,
  permissionCode: PermissionCode
): Promise<boolean> {
  const user = await db.orm.public.Users
    .where({ id: userId })
    .select("id", "role")
    .first();

  if (!user) {
    return false;
  }

  if (user.role === "admin") {
    return true;
  }

  const assignment = await db.orm.public.UserPermissions
    .where({ userId })
    .select("permissionId")
    .first();

  if (!assignment) {
    return false;
  }

  const permission = await db.orm.public.Permissions
    .where({ code: permissionCode })
    .select("id")
    .first();

  if (!permission) {
    return false;
  }

  const matchingAssignment = await db.orm.public.UserPermissions
    .where({
      userId,
      permissionId: permission.id,
    })
    .select("userId")
    .first();

  return Boolean(matchingAssignment);
}

export async function requirePermission(
  permissionCode: PermissionCode
): Promise<AuthUser> {
  const user = await requireAuth();

  const allowed = await hasPermission(
    user.userId,
    permissionCode
  );

  if (!allowed) {
    throw new Error("FORBIDDEN");
  }

  return user;
}
