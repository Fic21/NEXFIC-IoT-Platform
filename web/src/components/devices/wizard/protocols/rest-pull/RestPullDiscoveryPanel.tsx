"use client";

import type { DiscoveryResult } from "@/lib/rest-pull/api-discovery";
import {
  getValidSelectedDiscoveryFields,
  getWorkerJsonPath,
} from "./mapping";

type Props = {
  endpointName: string;
  responseBody?: unknown;
  discovery?: DiscoveryResult;
  testing: boolean;
  selectedFieldIds: string[];
  onDiscover: () => void;
  onSelectSupported: (ids: string[]) => void;
  onToggle: (id: string) => void;
  onApply: () => void;
};

export function RestPullDiscoveryPanel({
  endpointName,
  responseBody,
  discovery,
  testing,
  selectedFieldIds,
  onDiscover,
  onSelectSupported,
  onToggle,
  onApply,
}: Props) {
  const supportedFields = discovery
    ? getValidSelectedDiscoveryFields(
        discovery.fields,
        discovery.fields.map((field) => field.id)
      )
    : [];

  const selectedSupportedFields = discovery
    ? getValidSelectedDiscoveryFields(discovery.fields, selectedFieldIds)
    : [];

  const responseText =
    responseBody === undefined
      ? undefined
      : typeof responseBody === "string"
        ? responseBody
        : JSON.stringify(responseBody, null, 2) ?? String(responseBody);

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{endpointName}</h3>
          <p className="mt-1 text-sm text-slate-500">
            Lihat JSON, lalu pilih field yang ingin dijadikan parameter.
          </p>
        </div>

        <button
          type="button"
          onClick={onDiscover}
          disabled={testing || responseBody === undefined}
          className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {testing
            ? "Memuat..."
            : discovery
              ? "Muat Ulang Field"
              : "Tampilkan Field"}
        </button>
      </div>

      <details open className="overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
        <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-slate-100">
          JSON Response
        </summary>

        <div className="border-t border-slate-700 p-3">
          {responseText === undefined ? (
            <p className="text-sm text-slate-400">
              Belum ada response. Jalankan Connection Test terlebih dahulu.
            </p>
          ) : (
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all text-xs leading-5 text-emerald-300">
              {responseText}
            </pre>
          )}
        </div>
      </details>

      {discovery?.errors && discovery.errors.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          {discovery.errors.join(" ")}
        </div>
      )}

      {!discovery && (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500 dark:bg-slate-900">
          {responseBody === undefined
            ? "Respons endpoint belum tersedia. Kembali ke Connection Test."
            : "Klik Tampilkan Field untuk membaca struktur JSON di atas."}
        </p>
      )}

      {discovery && discovery.fields.length === 0 && (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500 dark:bg-slate-900">
          Tidak ditemukan field yang dapat dipetakan dari respons endpoint ini.
        </p>
      )}

      {discovery && discovery.fields.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Pilih Field
              <span className="ml-2 font-normal text-slate-500">
                {selectedSupportedFields.length} dipilih dari {supportedFields.length} yang didukung
              </span>
            </p>

            <div className="flex gap-3 text-xs font-medium">
              <button
                type="button"
                onClick={() =>
                  onSelectSupported(supportedFields.map((field) => field.id))
                }
                className="text-blue-700 hover:underline disabled:opacity-40 dark:text-blue-400"
                disabled={supportedFields.length === 0}
              >
                Pilih Semua
              </button>

              <button
                type="button"
                onClick={() => onSelectSupported([])}
                className="text-slate-500 hover:underline"
              >
                Kosongkan
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="hidden grid-cols-[auto_minmax(0,1fr)_minmax(120px,0.8fr)] gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 sm:grid">
              <span />
              <span>Field</span>
              <span>Sample Value</span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-700">
              {discovery.fields.map((field) => {
                const supported = supportedFields.some(
                  (item) => item.id === field.id
                );
                const selected = selectedFieldIds.includes(field.id);

                const sample =
                  field.sampleValue === null
                    ? "null"
                    : typeof field.sampleValue === "object"
                      ? JSON.stringify(field.sampleValue)
                      : String(field.sampleValue ?? "");

                return (
                  <label
                    key={field.id}
                    className={`grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 px-3 py-3 sm:grid-cols-[auto_minmax(0,1fr)_minmax(120px,0.8fr)] sm:items-center ${
                      !supported
                        ? "cursor-not-allowed bg-slate-50 opacity-60 dark:bg-slate-900"
                        : selected
                          ? "cursor-pointer bg-blue-50/70 dark:bg-blue-950/30"
                          : "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selected}
                      disabled={!supported}
                      onChange={() => onToggle(field.id)}
                    />

                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="break-all text-sm font-semibold">
                          {field.sourceKey}
                        </span>

                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {field.dataType}
                        </span>

                        {!supported && (
                          <span className="text-xs text-amber-600">
                            Tidak didukung
                          </span>
                        )}
                      </span>

                      <span className="mt-1 block break-all text-[11px] text-slate-400">
                        {getWorkerJsonPath(field) || field.selector.jsonPath || field.selector.kind}
                      </span>
                    </span>

                    <span className="col-start-2 min-w-0 break-all font-mono text-xs text-slate-600 dark:text-slate-300 sm:col-start-auto">
                      <span className="mr-2 font-sans text-[10px] text-slate-400 sm:hidden">
                        Sample:
                      </span>
                      {sample}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-700">
            <p className="text-sm text-slate-500">
              {selectedSupportedFields.length} field siap ditambahkan
            </p>

            <button
              type="button"
              onClick={onApply}
              disabled={selectedSupportedFields.length === 0}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Tambahkan Parameter
            </button>
          </div>
        </>
      )}
    </section>
  );
}
