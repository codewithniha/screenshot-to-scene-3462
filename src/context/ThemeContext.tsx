import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { API_CONFIG } from "@/services/api";

export type ThemeChoice = "light" | "dark" | "system";

export interface Preferences {
  theme: ThemeChoice;
  mirrorPreview: boolean;
  showGuides: boolean;
  cameraId: string;
  voiceURI: string;
  speechRate: number;
  speechVolume: number;
  largeText: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  /** "demo" explores the interface with labelled samples; "live" calls the model service. */
  mode: "demo" | "live";
  /** Overrides VITE_API_BASE_URL when filled in. */
  apiBaseUrl: string;
  sidebarCollapsed: boolean;
}

export const PREFERENCES_KEY = "silentspeak.preferences";

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "system",
  mirrorPreview: true,
  showGuides: true,
  cameraId: "",
  voiceURI: "",
  speechRate: 1,
  speechVolume: 1,
  largeText: false,
  highContrast: false,
  reducedMotion: false,
  mode: API_CONFIG.envBaseUrl ? "live" : "demo",
  apiBaseUrl: "",
  sidebarCollapsed: false,
};

interface PreferencesContextValue {
  preferences: Preferences;
  hydrated: boolean;
  resolvedTheme: "light" | "dark";
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/** Runs before first paint so the saved theme and accessibility settings never flash. */
export const PREFERENCES_BOOT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFERENCES_KEY,
)})||"{}");var t=p.theme||"system";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var c=document.documentElement.classList;c.toggle("dark",d);c.toggle("hc",!!p.highContrast);c.toggle("large-text",!!p.largeText);c.toggle("reduce-motion",!!p.reducedMotion);}catch(e){}})();`;

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences, hydrated] = useLocalStorage<Preferences>(
    PREFERENCES_KEY,
    DEFAULT_PREFERENCES,
  );
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(query.matches);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: "light" | "dark" =
    preferences.theme === "system" ? (systemDark ? "dark" : "light") : preferences.theme;

  useEffect(() => {
    if (!hydrated) return;
    const classes = document.documentElement.classList;
    classes.toggle("dark", resolvedTheme === "dark");
    classes.toggle("hc", preferences.highContrast);
    classes.toggle("large-text", preferences.largeText);
    classes.toggle("reduce-motion", preferences.reducedMotion);
  }, [
    hydrated,
    resolvedTheme,
    preferences.highContrast,
    preferences.largeText,
    preferences.reducedMotion,
  ]);

  const setPreference = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPreferences((previous) => ({ ...previous, [key]: value }));
    },
    [setPreferences],
  );

  const value = useMemo(
    () => ({ preferences, hydrated, resolvedTheme, setPreference }),
    [preferences, hydrated, resolvedTheme, setPreference],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error("usePreferences must be used inside PreferencesProvider");
  return context;
}
