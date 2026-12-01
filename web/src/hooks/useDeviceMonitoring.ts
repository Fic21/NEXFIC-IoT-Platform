
"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  DashboardResponse,
  HistoryPoint,
  MonitoringDevice,
  MonitoringParameter,
} from "@/lib/monitoring/types";

type HistoryRange = {
  start: string;
  end: string;
};

export function useDeviceMonitoring(deviceId: string) {
  const [device, setDevice] = useState<MonitoringDevice | null>(null);
  const [parameters, setParameters] = useState<MonitoringParameter[]>([]);
  const [connection, setConnection] = useState<{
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

  const loadDashboard = useCallback(async (initial = false) => {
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
      setLastRefresh(new Date().toISOString());

      setSelectedParameterId((current) => {
        if (
          current &&
          payload.data.parameters.some((item) => item.id === current)
        ) {
          return current;
        }

        return payload.data.parameters[0]?.id ?? "";
      });

      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat dashboard.",
      );
    } finally {
      if (initial) setLoading(false);
    }
  }, [deviceId]);

  const refreshLatest = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/devices/${encodeURIComponent(deviceId)}/latest`,
        { cache: "no-store" },
      );

      if (!response.ok) return;

      const payload = await response.json();

      if (!payload.success) return;

      setParameters(payload.data.parameters);
      setDevice((current) =>
        current
          ? { ...current, status: payload.data.deviceStatus }
          : current,
      );
      setLastRefresh(payload.data.serverTime);
    } catch {
      // Polling berikutnya akan mencoba kembali.
    }
  }, [deviceId]);

  const loadHistory = useCallback(
    async (range?: HistoryRange) => {
      if (!selectedParameterId) {
        setHistory([]);
        return;
      }

      setHistoryLoading(true);

      try {
        const query = new URLSearchParams({
          parameterId: selectedParameterId,
        });

        if (range?.start) query.set("start", range.start);
        if (range?.end) query.set("end", range.end);

        const response = await fetch(
          `/api/devices/${encodeURIComponent(deviceId)}/history?${query}`,
          { cache: "no-store" },
        );

        const payload = await response.json();

        if (!response.ok || !payload.success) {
          throw new Error(payload.message ?? "Gagal mengambil histori.");
        }

        setHistory(payload.data.points);
      } catch (err) {
        setHistory([]);
        setError(
          err instanceof Error ? err.message : "Gagal mengambil histori.",
        );
      } finally {
        setHistoryLoading(false);
      }
    },
    [deviceId, selectedParameterId],
  );

  useEffect(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void refreshLatest();
    }, 2000);

    return () => window.clearInterval(interval);
  }, [refreshLatest]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return {
    device,
    parameters,
    connection,
    selectedParameterId,
    setSelectedParameterId,
    history,
    loading,
    historyLoading,
    error,
    lastRefresh,
    refresh: refreshLatest,
    loadHistory,
  };
}
