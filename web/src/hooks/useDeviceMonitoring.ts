
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  DashboardResponse,
  HistoryPoint,
  LatestResponse,
  MonitoringDevice,
  MonitoringEndpoint,
  MonitoringParameter,
} from "@/lib/monitoring/types";

type HistoryRange = {
  start: string;
  end: string;
};

export function useDeviceMonitoring(deviceId: string) {
  const [device, setDevice] = useState<MonitoringDevice | null>(null);
  const [parameters, setParameters] = useState<MonitoringParameter[]>([]);
  const [endpoints, setEndpoints] = useState<MonitoringEndpoint[]>([]);

  const [connection, setConnection] = useState<{
    protocol: string;
    status: string;
    lastConnectedAt: string | null;
    lastAttemptAt: string | null;
    lastError: string | null;
  } | null>(null);

  const [selectedParameterId, setSelectedParameterId] = useState("");
  const [history, setHistory] = useState<HistoryPoint[]>([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);
  const [pollingIntervalMs, setPollingIntervalMs] = useState(5000);

  const latestRequestRef = useRef(false);
  const historyRequestRef = useRef(false);
  const historyAbortRef = useRef<AbortController | null>(null);
  const historyRequestIdRef = useRef(0);

  const selectedParameterRef = useRef("");
  const historyRangeRef = useRef<HistoryRange | undefined>(undefined);

  const loadDashboard = useCallback(
    async (initial = false) => {
      if (initial) setLoading(true);

      try {
        const response = await fetch(
          `/api/devices/${encodeURIComponent(deviceId)}/dashboard`,
          { cache: "no-store" },
        );

        const payload = (await response.json()) as DashboardResponse;

        if (!response.ok || !payload.success) {
          throw new Error(
            (payload as unknown as { message?: string }).message ??
              "Gagal mengambil dashboard.",
          );
        }

        setDevice(payload.data.device);
        setParameters(payload.data.parameters);
        setConnection(payload.data.connection);

        setSelectedParameterId((current) => {
          const next =
            current &&
            payload.data.parameters.some((item) => item.id === current)
              ? current
              : payload.data.parameters[0]?.id ?? "";

          selectedParameterRef.current = next;
          return next;
        });

        setLastRefresh(new Date().toISOString());
        setError("");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal memuat dashboard.",
        );
      } finally {
        if (initial) setLoading(false);
      }
    },
    [deviceId],
  );

  const loadHistory = useCallback(
    async (range?: HistoryRange, silent = false) => {
      if (range !== undefined) {
        historyRangeRef.current = range;
      }

      const parameterId = selectedParameterRef.current;

      if (!parameterId) {
        setHistory([]);
        return;
      }

      if (silent && historyRequestRef.current) return;

      if (!silent) {
        historyAbortRef.current?.abort();
      }

      const controller = new AbortController();
      const requestId = ++historyRequestIdRef.current;

      historyAbortRef.current = controller;
      historyRequestRef.current = true;

      if (!silent) setHistoryLoading(true);

      try {
        const query = new URLSearchParams({ parameterId });
        const activeRange = historyRangeRef.current;

        if (activeRange?.start) {
          query.set("start", activeRange.start);
        }

        if (activeRange?.end) {
          query.set("end", activeRange.end);
        }

        const response = await fetch(
          `/api/devices/${encodeURIComponent(deviceId)}/history?${query.toString()}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const payload = await response.json();

        if (!response.ok || !payload.success) {
          throw new Error(payload.message ?? "Gagal mengambil histori.");
        }

        if (
          requestId === historyRequestIdRef.current &&
          selectedParameterRef.current === parameterId
        ) {
          setHistory(payload.data.points as HistoryPoint[]);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        if (!silent && requestId === historyRequestIdRef.current) {
          setError(
            err instanceof Error ? err.message : "Gagal mengambil histori.",
          );
        }
      } finally {
        if (requestId === historyRequestIdRef.current) {
          historyRequestRef.current = false;
          historyAbortRef.current = null;

          if (!silent) setHistoryLoading(false);
        }
      }
    },
    [deviceId],
  );

  const refreshLatest = useCallback(async () => {
    if (latestRequestRef.current) return;

    latestRequestRef.current = true;

    try {
      const response = await fetch(
        `/api/devices/${encodeURIComponent(deviceId)}/latest`,
        { cache: "no-store" },
      );

      const payload = (await response.json()) as LatestResponse;

      if (!response.ok || !payload.success) {
        throw new Error(
          (payload as unknown as { message?: string }).message ??
            "Gagal memperbarui data monitoring.",
        );
      }

      setParameters(payload.data.parameters);
      setEndpoints(payload.data.endpoints ?? []);

      setDevice((current) =>
        current
          ? { ...current, status: payload.data.deviceStatus }
          : current,
      );

      setPollingIntervalMs(
        Math.max(1000, payload.data.pollingIntervalMs || 5000),
      );

      setLastRefresh(payload.data.serverTime);
      setError("");

      await loadHistory(undefined, true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui data monitoring.",
      );
    } finally {
      latestRequestRef.current = false;
    }
  }, [deviceId, loadHistory]);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      await loadDashboard(true);

      if (!cancelled) {
        await refreshLatest();
      }
    }

    void initialize();

    return () => {
      cancelled = true;
      historyAbortRef.current?.abort();
    };
  }, [loadDashboard, refreshLatest]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshLatest();
    }, pollingIntervalMs);

    return () => window.clearInterval(interval);
  }, [refreshLatest, pollingIntervalMs]);

  useEffect(() => {
    selectedParameterRef.current = selectedParameterId;
    historyRangeRef.current = undefined;

    setHistory([]);
    void loadHistory();
  }, [selectedParameterId, loadHistory]);

  return {
    device,
    parameters,
    endpoints,
    connection,
    selectedParameterId,
    setSelectedParameterId,
    history,
    loading,
    historyLoading,
    error,
    lastRefresh,
    pollingIntervalMs,
    refresh: refreshLatest,
    loadHistory,
  };
}
