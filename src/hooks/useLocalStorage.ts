import { useCallback, useEffect, useState } from "react";

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * State persisted in localStorage. Renders `initial` on the server and on first
 * paint, then loads the stored value, so `hydrated` tells when it is safe to trust.
 */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        setValue(
          isPlainObject(initial) && isPlainObject(parsed)
            ? ({ ...initial, ...parsed } as T)
            : (parsed as T),
        );
      }
    } catch {
      // Unreadable storage falls back to the initial value.
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(previous) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Storage may be full or blocked; keep the in-memory value.
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, update, hydrated] as const;
}
