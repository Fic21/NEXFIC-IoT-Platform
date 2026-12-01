
import Link from "next/link";
import {
  ArrowLeft,
  Activity,
  RefreshCw,
} from "lucide-react";

type Props = {
  name: string;
  deviceKey: string;
  deviceType: string;
  refreshing?: boolean;
  onRefresh: () => void;
};

export default function MonitoringHeader({
  name,
  deviceKey,
  deviceType,
  refreshing = false,
  onRefresh,
}: Props) {
  return (
    <>
      <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
        <div>
          <p className="text-xs font-medium text-slate-400">
            NEXFIC / DEVICES / MONITORING
          </p>
          <h1 className="mt-1 text-lg font-bold text-slate-900">
            Device Monitoring
          </h1>
        </div>

        <Link
          href="/devices"
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Devices
        </Link>
      </header>

      <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600">
            <Activity size={14} />
            LIVE MONITORING
          </div>

          <h2 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">
            {name}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {deviceKey} · {deviceType}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>
    </>
  );
}
