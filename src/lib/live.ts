import { useEffect, useRef, useState } from "react";

const listeners = new Set<() => void>();

/** Makes every live value reload, for example after a transaction. */
export function refreshAll(): void {
  for (const listener of listeners) listener();
}

export interface Live<T> {
  data: T | undefined;
  failed: boolean;
}

/** Loads a value, then reloads it on an interval while the tab is visible. Pass a null key to pause. */
export function useLive<T>(key: string | null, load: () => Promise<T>, interval = 6_000): Live<T> {
  const [state, setState] = useState<Live<T> & { key: string | null }>({ key: null, data: undefined, failed: false });
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (key === null) return;
    let current = 0;
    let stopped = false;
    const run = async () => {
      const id = ++current;
      try {
        const data = await loadRef.current();
        if (!stopped && id === current) setState({ key, data, failed: false });
      } catch {
        if (!stopped && id === current) {
          setState((old) => ({ key, data: old.key === key ? old.data : undefined, failed: true }));
        }
      }
    };
    void run();
    listeners.add(run);
    const timer = setInterval(() => document.visibilityState === "visible" && void run(), interval);
    return () => {
      stopped = true;
      listeners.delete(run);
      clearInterval(timer);
    };
  }, [key, interval]);

  return state.key === key ? state : { data: undefined, failed: false };
}

/** Current time in seconds, updated on an interval. */
export function useNow(interval = 1_000): number {
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() / 1000), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}
