'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './api';

interface ResourceState<T> {
  data: T;
  error: string | null;
  loading: boolean;
}

/**
 * Loads data when a page opens and, with `refreshMs`, keeps it fresh while the
 * tab is visible. A failed load reports its error and keeps the last good data.
 * `load` must be stable (module-level or wrapped in useCallback).
 */
export function useResource<T>(
  load: () => Promise<T>,
  initial: T,
  { refreshMs }: { refreshMs?: number } = {},
) {
  const [state, setState] = useState<ResourceState<T>>({ data: initial, error: null, loading: true });
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const data = await load();
      if (request === latestRequest.current) setState({ data, error: null, loading: false });
    } catch (cause) {
      if (request === latestRequest.current) {
        setState((previous) => ({
          ...previous,
          error: errorMessage(cause, 'Could not load this page.'),
          loading: false,
        }));
      }
    }
  }, [load]);

  useEffect(() => {
    const first = setTimeout(reload, 0);
    const timer = refreshMs
      ? setInterval(() => {
          if (!document.hidden) void reload();
        }, refreshMs)
      : undefined;
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      latestRequest.current += 1;
    };
  }, [reload, refreshMs]);

  const setData = useCallback((update: (current: T) => T) => {
    setState((previous) => ({ ...previous, data: update(previous.data) }));
  }, []);

  return { ...state, reload, setData };
}
