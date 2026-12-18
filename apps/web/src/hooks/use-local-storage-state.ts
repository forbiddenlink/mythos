import { useCallback, useMemo, useState, useSyncExternalStore } from "react";

/**
 * A localStorage-backed value that needs no effect to hydrate. The server and
 * hydration render see `fallback`; the client then reads storage through
 * useSyncExternalStore, so there is no setState-in-effect.
 *
 * Storage can be blocked or full, so when persisting a write fails the value
 * is held in this hook instance and stays visible until it unmounts.
 */

const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * `parse` must be a stable function (module level). It receives the raw
 * stored string, or null when unset or unreadable, and must not throw.
 */
export function useLocalStorageState<T>(
  key: string,
  parse: (raw: string | null) => T,
  serialize: (value: T) => string,
  fallback: T,
): [T, (value: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [unsaved, setUnsaved] = useState<string | null>(null);
  const value = useMemo(
    () => (hydrated ? parse(unsaved ?? raw) : fallback),
    [hydrated, parse, unsaved, raw, fallback],
  );

  const setValue = useCallback(
    (next: T) => {
      const serialized = serialize(next);
      try {
        localStorage.setItem(key, serialized);
        setUnsaved(null);
      } catch {
        // Keep the value on screen when browser storage is full or blocked.
        setUnsaved(serialized);
      }
      notify();
    },
    [key, serialize],
  );

  return [value, setValue];
}
