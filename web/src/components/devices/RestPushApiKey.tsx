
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
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <KeyRound size={20} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            REST Push API Key
          </h3>
          <p className="text-xs text-slate-500">
            Kredensial autentikasi perangkat ESP32.
          </p>
        </div>
      </div>

      <div className="mt-5">
        <label className="mb-2 block text-sm font-medium text-slate-700">
          API Key
        </label>

        <div className="flex gap-2">
          <input
            type={visible ? "text" : "password"}
            readOnly
            value={apiKey}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-sm text-slate-800"
          />

          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            className="rounded-lg border border-slate-300 px-3 text-slate-600 hover:bg-slate-50"
            title={visible ? "Sembunyikan API Key" : "Tampilkan API Key"}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>

          <button
            type="button"
            onClick={() => void copyApiKey()}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
            <span className="hidden sm:inline">
              {copied ? "Copied" : "Copy"}
            </span>
          </button>
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        <p className="font-medium text-slate-800">
          Ingest Endpoint
        </p>
        <code className="mt-1 block break-all text-indigo-700">
          /api/rest-push/ingest
        </code>
      </div>

      <p className="mt-3 text-xs text-amber-700">
        Jangan bagikan API Key kepada orang lain. Gunakan hanya pada
        perangkat atau gateway yang berwenang.
      </p>
    </section>
  );
}
