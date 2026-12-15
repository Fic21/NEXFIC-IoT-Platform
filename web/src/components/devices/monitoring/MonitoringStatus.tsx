import { CircleAlert } from "lucide-react";
import { formatDateTime, isDeviceOnline } from "@/lib/monitoring/formatters";

type Props = {
  status: string;
  lastConnectedAt?: string | null;
  lastAttemptAt?: string | null;
  lastError?: string | null;
  lastRefresh?: string | null;
};

export default function MonitoringStatus({
  status,
  lastConnectedAt,
  lastAttemptAt,
  lastError,
  lastRefresh,
}: Props) {
  const online = isDeviceOnline(status);

  return (
    <div
      tabIndex={0}
      className="group relative inline-flex items-center outline-none"
      aria-label="Detail status koneksi"
    >
      <span className={`inline-flex cursor-default items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        online ? "text-emerald-700" : "text-rose-600"
      }`}>
        <span className={`h-1.5 w-1.5 rounded-full ${
          online ? "bg-emerald-500" : "bg-rose-500"
        }`} />
        {online ? "Online" : "Offline"}
      </span>

      <div className="invisible absolute right-0 top-full z-50 mt-2 w-64 translate-y-1 rounded-lg border border-slate-200 bg-white p-3 opacity-0 shadow-xl transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus:visible group-focus:translate-y-0 group-focus:opacity-100">
        <p className="mb-2 text-xs font-semibold text-slate-800">Connection Details</p>
        <div className="space-y-1.5 text-[11px] text-slate-500">
          <p>Status: <span className="font-semibold text-slate-700">{status || "Unknown"}</span></p>
          <p>Last connected: {formatDateTime(lastConnectedAt)}</p>
          <p>Last attempt: {formatDateTime(lastAttemptAt)}</p>
          <p>Dashboard updated: {formatDateTime(lastRefresh)}</p>
        </div>
        {lastError && (
          <div className="mt-2 flex gap-1.5 border-t border-slate-100 pt-2 text-[11px] text-rose-600">
            <CircleAlert size={13} className="mt-0.5 shrink-0" />
            <span className="break-words">{lastError}</span>
          </div>
        )}
      </div>
    </div>
  );
}
