
"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  RefreshCw,
  Check,
  AlertCircle,
} from "lucide-react";

type Props = {
  deviceId: string;
};

export default function RestPushApiKey({ deviceId }: Props) {
  const [apiKey, setApiKey] = useState("");
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadApiKey() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/devices/${encodeURIComponent(deviceId)}/rest-push-key`,
          {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin",
          },
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Gagal mengambil API Key.",
          );
        }

        if (active) {
          setApiKey(result.data.apiKey);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal mengambil API Key.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadApiKey();

    return () => {
      active = false;
    };
  }, [deviceId]);

  async function copyApiKey() {
    if (!apiKey) return;

    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);

      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Tidak dapat menyalin API Key.");
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <RefreshCw size={16} className="animate-spin" />
          Memuat API Key...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5">
        <div className="flex items-start gap-2 text-sm text-rose-700">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  if (!apiKey) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        title="REST Push API Key"
        aria-label="REST Push API Key"
        aria-expanded={expanded}
        className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${
          expanded ? "bg-blue-50 text-blue-600" : "text-slate-500 hover:bg-blue-50 hover:text-blue-600"
        }`}
      >
        <KeyRound size={16} />
      </button>

      {expanded && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-110px))] rounded-lg border border-slate-200 bg-white p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">REST Push API Key</h3>
            <button type="button" onClick={() => setExpanded(false)} className="text-xs text-slate-400 hover:text-slate-700">Tutup</button>
          </div>

          {loading ? (
            <div className="flex items-center gap-2 py-3 text-xs text-slate-500">
              <RefreshCw size={14} className="animate-spin" /> Memuat API Key...
            </div>
          ) : error ? (
            <div className="flex items-start gap-2 text-xs text-rose-600">
              <AlertCircle size={15} className="shrink-0" /> {error}
            </div>
          ) : apiKey ? (
            <>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">API Key</label>
              <div className="flex gap-1.5">
                <input
                  type={visible ? "text" : "password"}
                  readOnly
                  value={apiKey}
                  className="min-w-0 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-2 font-mono text-xs"
                />
                <button type="button" onClick={() => setVisible((value) => !value)} title={visible ? "Sembunyikan" : "Tampilkan"} className="rounded-md border border-slate-200 px-2 text-slate-500 hover:bg-slate-50">
                  {visible ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button type="button" onClick={() => void copyApiKey()} title="Salin API Key" className="rounded-md bg-blue-600 px-2 text-white hover:bg-blue-700">
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </div>
              <p className="mt-3 text-[11px] text-slate-500">Ingest Endpoint</p>
              <code className="mt-1 block break-all rounded bg-slate-50 p-2 text-[11px] text-blue-700">/api/rest-push/ingest</code>
              <p className="mt-2 text-[10px] text-amber-700">Jangan bagikan API Key kepada pihak lain.</p>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
