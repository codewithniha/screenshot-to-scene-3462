import { createContext, useCallback, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { createId } from "@/utils/format";

export interface SessionEntry {
  id: string;
  phrase: string;
  timestamp: string;
  /** Model-reported confidence for the original prediction, when there was one. */
  confidence: number | null;
  /** True when the user replaced the model's prediction with another phrase. */
  corrected: boolean;
  predictedPhrase: string | null;
  source: "recognition" | "manual";
  confirmed: boolean;
  /** True when the underlying result was a demonstration sample. */
  demo: boolean;
}

export interface Session {
  id: string;
  startedAt: string;
  endedAt: string | null;
  entries: SessionEntry[];
}

interface SessionStore {
  sessions: Session[];
  activeId: string | null;
}

interface SessionContextValue {
  hydrated: boolean;
  sessions: Session[];
  activeSession: Session | null;
  addEntry: (entry: Omit<SessionEntry, "id" | "timestamp">) => void;
  deleteEntry: (sessionId: string, entryId: string) => void;
  clearActiveSession: () => void;
  startNewSession: () => void;
  deleteSession: (sessionId: string) => void;
  clearAllSessions: () => void;
}

export const SESSIONS_KEY = "silentspeak.sessions";
const EMPTY: SessionStore = { sessions: [], activeId: null };

const SessionContext = createContext<SessionContextValue | null>(null);

/** Only phrases and their metadata are stored. Raw video never is. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [store, setStore, hydrated] = useLocalStorage<SessionStore>(SESSIONS_KEY, EMPTY);

  const addEntry = useCallback(
    (entry: Omit<SessionEntry, "id" | "timestamp">) => {
      const now = new Date().toISOString();
      const full: SessionEntry = { ...entry, id: createId(), timestamp: now };
      setStore((previous) => {
        const active = previous.sessions.find((s) => s.id === previous.activeId);
        if (!active) {
          const session: Session = { id: createId(), startedAt: now, endedAt: null, entries: [full] };
          return { sessions: [session, ...previous.sessions], activeId: session.id };
        }
        return {
          ...previous,
          sessions: previous.sessions.map((s) =>
            s.id === active.id ? { ...s, entries: [...s.entries, full] } : s,
          ),
        };
      });
    },
    [setStore],
  );

  const deleteEntry = useCallback(
    (sessionId: string, entryId: string) => {
      setStore((previous) => ({
        ...previous,
        sessions: previous.sessions.map((s) =>
          s.id === sessionId ? { ...s, entries: s.entries.filter((e) => e.id !== entryId) } : s,
        ),
      }));
    },
    [setStore],
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      setStore((previous) => ({
        sessions: previous.sessions.filter((s) => s.id !== sessionId),
        activeId: previous.activeId === sessionId ? null : previous.activeId,
      }));
    },
    [setStore],
  );

  const clearActiveSession = useCallback(() => {
    setStore((previous) => ({
      sessions: previous.sessions.filter((s) => s.id !== previous.activeId),
      activeId: null,
    }));
  }, [setStore]);

  const startNewSession = useCallback(() => {
    const now = new Date().toISOString();
    setStore((previous) => ({
      sessions: previous.sessions
        .filter((s) => s.id !== previous.activeId || s.entries.length > 0)
        .map((s) => (s.id === previous.activeId ? { ...s, endedAt: now } : s)),
      activeId: null,
    }));
  }, [setStore]);

  const clearAllSessions = useCallback(() => setStore(EMPTY), [setStore]);

  const value = useMemo<SessionContextValue>(
    () => ({
      hydrated,
      sessions: store.sessions,
      activeSession: store.sessions.find((s) => s.id === store.activeId) ?? null,
      addEntry,
      deleteEntry,
      clearActiveSession,
      startNewSession,
      deleteSession,
      clearAllSessions,
    }),
    [
      hydrated,
      store,
      addEntry,
      deleteEntry,
      clearActiveSession,
      startNewSession,
      deleteSession,
      clearAllSessions,
    ],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
