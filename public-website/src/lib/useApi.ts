import { useEffect, useState } from 'react';
import { api, ApiError } from './api';

export type Loadable<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: ApiError };

const cache = new Map<string, unknown>();

/** Reads a public endpoint. Results are cached for the visit, so moving between pages does not refetch. */
export function useApi<T>(path: string | null): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>(() =>
    path && cache.has(path) ? { status: 'ready', data: cache.get(path) as T } : { status: 'loading' },
  );
  useEffect(() => {
    if (!path) return;
    if (cache.has(path)) {
      setState({ status: 'ready', data: cache.get(path) as T });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: 'loading' });
    api
      .get<T>(path, ctrl.signal)
      .then((data) => {
        cache.set(path, data);
        setState({ status: 'ready', data });
      })
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setState({ status: 'error', error: e instanceof ApiError ? e : new ApiError(0, 'Something went wrong.') });
      });
    return () => ctrl.abort();
  }, [path]);
  return state;
}
