
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  LayoutDashboard,
  Cpu,
  Monitor,
  Gauge,
  Zap,
  Bell,
  Settings,
  Users,
  ShieldCheck,
  ClipboardList,
  ScrollText,
  ChevronLeft,
  ArrowLeft,
} from "lucide-react";

const userNavigation = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Devices", href: "/devices", icon: Cpu },
  { label: "Monitoring", href: "/monitoring", icon: Monitor },
  { label: "Control", href: "/control", icon: Gauge },
  { label: "Automation", href: "/automation", icon: Zap },
  { label: "Alerts", href: "/alerts", icon: Bell },
  { label: "Settings", href: "/settings", icon: Settings },
];

const adminNavigation = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "User Management", href: "/admin/users", icon: Users },
  { label: "Access Control", href: "/admin/access-control", icon: ShieldCheck },
  { label: "Device Management", href: "/admin/devices", icon: Cpu },
  { label: "Activity Monitoring", href: "/admin/activities", icon: Activity },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: ScrollText },
  { label: "System Settings", href: "/admin/settings", icon: Settings },
];

export default function DashboardSidebar() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);

  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const navigation = isAdmin ? adminNavigation : userNavigation;

  return (
    <aside
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-800 bg-slate-950 text-white shadow-xl transition-[width] duration-300 ease-in-out ${
        expanded ? "w-[260px]" : "w-[76px]"
      }`}
    >
      <div
        className={`flex h-20 shrink-0 items-center border-b border-slate-800 ${
          expanded ? "gap-3 px-5" : "justify-center"
        }`}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/30">
          <Activity size={23} />
        </div>

        {expanded && (
          <div className="whitespace-nowrap">
            <p className="text-base font-bold">NEXFIC</p>
            <p className="text-[10px] uppercase tracking-wider text-slate-400">
              {isAdmin ? "Administration" : "IoT Platform"}
            </p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-2 overflow-y-auto px-3 py-6">
        {navigation.map((item) => {
          const Icon = item.icon;

          const active =
            item.href === "/admin" || item.href === "/"
              ? pathname === item.href
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={!expanded ? item.label : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl transition-colors ${
                expanded ? "px-3" : "justify-center"
              } ${
                active
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={20} className="shrink-0" />

              {expanded && (
                <span className="whitespace-nowrap text-sm font-medium">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-slate-800 p-4">
        {isAdmin && (
          <Link
            href="/"
            title={!expanded ? "Back to Dashboard" : undefined}
            className={`mb-4 flex h-10 items-center gap-3 rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white ${
              expanded ? "px-3" : "justify-center"
            }`}
          >
            <ArrowLeft size={19} className="shrink-0" />
            {expanded && (
              <span className="whitespace-nowrap text-sm">
                Back to Dashboard
              </span>
            )}
          </Link>
        )}

        <div className={`flex items-center ${
          expanded ? "gap-3" : "justify-center"
        }`}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm font-bold text-indigo-400">
            F
          </div>

          {expanded && (
            <div className="whitespace-nowrap">
              <p className="text-xs font-semibold text-slate-300">
                Created by Fikra
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                NEXFIC Platform
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
