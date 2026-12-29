import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('supabase client scaffold', () => {
  it('returns null when neither env var is set', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');

    const { getSupabaseClient, isSupabaseConfigured } = await import('../supabaseClient');

    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseClient()).toBeNull();
  });

  it('treats placeholder URLs as unconfigured', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://YOUR_PROJECT.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_demo');

    const { isSupabaseConfigured, getSupabaseClient } = await import('../supabaseClient');

    expect(isSupabaseConfigured()).toBe(false);
    expect(getSupabaseClient()).toBeNull();
  });

  it('creates a single client from the project URL and publishable key', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://hhxuljwqtobbsafigumx.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_demo');

    const { getSupabaseClient, supabaseUrl, supabasePublishableKey, resetSupabaseClient } =
      await import('../supabaseClient');

    expect(supabaseUrl).toBe('https://hhxuljwqtobbsafigumx.supabase.co');
    expect(supabasePublishableKey).toBe('sb_publishable_demo');
    const client = getSupabaseClient();
    expect(client).not.toBeNull();
    expect(getSupabaseClient()).toBe(client);
    expect(typeof client?.from).toBe('function');
    expect(typeof client?.channel).toBe('function');

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    resetSupabaseClient();
    expect(getSupabaseClient()).not.toBe(client);
    warn.mockRestore();
  });
});
