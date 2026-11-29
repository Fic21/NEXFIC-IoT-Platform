
import { redirect } from "next/navigation";
import {
  Activity,
  Bell,
  Clock3,
  Cpu,
  Database,
  LogOut,
  Radio,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { connection } from "next/server";

import DashboardSidebar from "./dashboard-sidebar";
import DashboardMonitor from "./dashboard-monitor";
import { getSession, clearSession } from "@/lib/session";
import { db } from "@/prisma/db";

type DashboardUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

async function getDashboardUser(): Promise<DashboardUser | null> {
  const session = await getSession();

  if (!session) return null;

  const user = await db.orm.public.Users
    .where({ id: session.userId })
    .select("id", "name", "email", "role")
    .first();

  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

async function logoutAction() {
  "use server";

  await clearSession();
  redirect("/login");
}

export default async function DashboardPage() {
  await connection();

  const user = await getDashboardUser();

  if (!user) {
    redirect("/login");
  }

  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <DashboardSidebar />

      <main className="min-h-screen pl-[76px]">
        {/* TOPBAR */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur-xl md:px-8">
          <div>
            <p className="text-xs font-medium text-slate-400">
              NEXFIC / WORKSPACE
            </p>
            <h1 className="mt-1 text-lg font-bold text-slate-900">
              Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50"
            >
              <Bell size={19} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-500" />
            </button>

            <div className="hidden items-center gap-3 border-l border-slate-200 pl-4 sm:flex">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-800">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">
                  {user.role}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-sm font-bold text-indigo-700">
                {initials}
              </div>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={17} />
                <span className="hidden md:inline">Logout</span>
              </button>
            </form>
          </div>
        </header>

        {/* DASHBOARD CONTENT */}
        <div className="mx-auto max-w-[1600px] space-y-8 p-5 md:p-8">

          {/* DEVICE MONITOR */}
          <section>
            <DashboardMonitor />
          </section>

          {/* INFRASTRUCTURE */}
          <section>
            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Infrastructure
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Platform components and service configuration.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <InfrastructureCard
                title="Web Application"
                description="NEXFIC dashboard"
                icon={Radio}
                status="Not verified"
              />

              <InfrastructureCard
                title="Database"
                description="PostgreSQL connection"
                icon={Database}
                status="Not verified"
              />

              <InfrastructureCard
                title="Authentication"
                description="User session"
                icon={ShieldCheck}
                status="Active session"
              />
            </div>
          </section>

          {/* FOOTER */}
          <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
            NEXFIC IoT Platform
          </footer>
        </div>
      </main>
    </div>
  );
}

import type { LucideIcon } from "lucide-react";

function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconClass,
}: {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold text-slate-900">{value}</p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function InfrastructureCard({
  title,
  description,
  icon: Icon,
  status,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  status: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="rounded-xl bg-slate-100 p-3 text-slate-600">
        <Icon size={21} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
        <p className="mt-2 text-xs font-medium text-slate-500">{status}</p>
      </div>
    </div>
  );
}
