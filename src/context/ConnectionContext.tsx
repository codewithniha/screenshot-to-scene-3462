import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { API_CONFIG, describeApiError, normalizeBaseUrl, toApiError } from "@/services/api";
import { checkHealth } from "@/services/modelService";
import { usePreferences } from "./ThemeContext";

export type ConnectionStatus = "demo" | "connecting" | "connected" | "unavailable";

interface ConnectionContextValue {
  status: ConnectionStatus;
  mode: "demo" | "live";
  /** Address in use: the one saved in Settings, otherwise VITE_API_BASE_URL. */
  baseUrl: string;
  detail: string | null;
  modelVersion: string | null;
  lastCheckedAt: string | null;
  test: () => Promise<void>;
}

const ConnectionContext = createContext<ConnectionContextValue | null>(null);

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const { preferences, hydrated } = usePreferences();
  const mode = preferences.mode;
  const baseUrl = normalizeBaseUrl(preferences.apiBaseUrl) || normalizeBaseUrl(API_CONFIG.envBaseUrl);
  const [status, setStatus] = useState<ConnectionStatus>(mode === "demo" ? "demo" : "connecting");
  const [detail, setDetail] = useState<string | null>(null);
  const [modelVersion, setModelVersion] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const test = useCallback(async () => {
    controllerRef.current?.abort();
    setModelVersion(null);
    if (mode === "demo") {
      setStatus("demo");
      setDetail(null);
      return;
    }
    if (!baseUrl) {
      setStatus("unavailable");
      setDetail("No model service address is configured. Add one in Settings.");
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    setStatus("connecting");
    setDetail(null);
    try {
      const health = await checkHealth(baseUrl, controller.signal);
      if (controllerRef.current !== controller) return;
      setStatus("connected");
      setModelVersion(health.modelVersion);
    } catch (error) {
      if (controllerRef.current !== controller || toApiError(error).kind === "aborted") return;
      setStatus("unavailable");
      setDetail(describeApiError(error));
    } finally {
      if (controllerRef.current === controller) setLastCheckedAt(new Date().toISOString());
    }
  }, [mode, baseUrl]);

  useEffect(() => {
    if (!hydrated) return;
    void test();
    return () => controllerRef.current?.abort();
  }, [hydrated, test]);

  const value = useMemo(
    () => ({ status, mode, baseUrl, detail, modelVersion, lastCheckedAt, test }),
    [status, mode, baseUrl, detail, modelVersion, lastCheckedAt, test],
  );

  return <ConnectionContext.Provider value={value}>{children}</ConnectionContext.Provider>;
}

export function useConnection(): ConnectionContextValue {
  const context = useContext(ConnectionContext);
  if (!context) throw new Error("useConnection must be used inside ConnectionProvider");
  return context;
}
