
import { CheckCircle2, CircleAlert, Wifi, WifiOff } from "lucide-react";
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
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`rounded-xl p-3 ${
              online
                ? "bg-emerald-50 text-emerald-600"
                : "bg-rose-50 text-rose-600"
            }`}
          >
            {online ? <Wifi size={22} /> : <WifiOff size={22} />}
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900">
              Connection status
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  online ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              <span
                className={`text-sm font-semibold ${
                  online ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {status || "Unknown"}
              </span>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          <p className="flex items-center gap-1.5">
            {online ? (
              <CheckCircle2 size={13} />
            ) : (
              <CircleAlert size={13} />
            )}
            Last connected: {formatDateTime(lastConnectedAt)}
          </p>
          <p className="mt-1">
            Last attempt: {formatDateTime(lastAttemptAt)}
          </p>
          <p className="mt-1">
            Dashboard updated: {formatDateTime(lastRefresh)}
          </p>
        </div>
      </div>

      {lastError && (
        <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">
          {lastError}
        </div>
      )}
    </section>
  );
}
