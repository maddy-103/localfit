import type { Api } from './types';
import { mockApi } from './mock';
import { httpApi } from './http';

/**
 * The single API boundary. Screens import `api` and never a mock or fetch.
 * VITE_API_MODE=mock (default), http or supabase.
 *
 * The Supabase adapter is loaded on demand so @supabase/supabase-js stays out
 * of the initial bundle.
 */
function lazySupabaseApi(): Api {
  let loaded: Promise<Api> | null = null;
  const get = (): Promise<Api> =>
    (loaded ??= import('./supabaseApi').then((module) => module.supabaseApi));

  const proxy = {} as Api;
  for (const key of Object.keys(mockApi) as Exclude<keyof Api, 'subscribe'>[]) {
    (proxy as unknown as Record<string, unknown>)[key] = (...args: unknown[]) =>
      get().then((api) => (api[key] as (...a: unknown[]) => unknown)(...args));
  }
  proxy.subscribe = (topic, callback) => {
    let off: (() => void) | undefined;
    let cancelled = false;
    void get().then((api) => {
      if (!cancelled) off = api.subscribe(topic, callback);
    });
    return () => {
      cancelled = true;
      off?.();
    };
  };
  return proxy;
}

const mode = (import.meta.env.VITE_API_MODE as string | undefined) ?? 'mock';

export const api: Api =
  mode === 'supabase' ? lazySupabaseApi() : mode === 'http' ? httpApi : mockApi;

export const apiMode = mode === 'supabase' ? 'supabase' : mode === 'http' ? 'http' : 'mock';
