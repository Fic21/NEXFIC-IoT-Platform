
"use client";

import { useState } from "react";
import { CalendarDays, Search } from "lucide-react";

type Props = {
  loading: boolean;
  onApply: (range: { start: string; end: string }) => void;
};

export default function HistoryFilter({ loading, onApply }: Props) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (start && end && new Date(start) > new Date(end)) {
      return;
    }

    onApply({
      start: start ? new Date(start).toISOString() : "",
      end: end ? new Date(end).toISOString() : "",
    });
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-end"
    >
      <label className="min-w-0 flex-1">
        <span className="mb-1.5 block text-xs font-semibold text-slate-500">
          From
        </span>
        <span className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3">
          <CalendarDays size={15} className="shrink-0 text-slate-400" />
          <input
            type="datetime-local"
            value={start}
            onChange={(event) => setStart(event.target.value)}
            className="w-full min-w-0 bg-transparent py-2.5 text-xs text-slate-700 outline-none"
          />
        </span>
      </label>

      <label className="min-w-0 flex-1">
        <span className="mb-1.5 block text-xs font-semibold text-slate-500">
          To
        </span>
        <span className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3">
          <CalendarDays size={15} className="shrink-0 text-slate-400" />
          <input
            type="datetime-local"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
            className="w-full min-w-0 bg-transparent py-2.5 text-xs text-slate-700 outline-none"
          />
        </span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
      >
        <Search size={14} />
        {loading ? "Loading..." : "Apply Filter"}
      </button>
    </form>
  );
}
