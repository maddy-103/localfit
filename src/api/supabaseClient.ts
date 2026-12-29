import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase client scaffold. Only the public publishable key is read here;
 * never put a service_role or secret key in a VITE_* variable.
 *
 * The app still selects its API adapter through `src/api/client.ts`
 * (`VITE_API_MODE=mock|http`). A Supabase adapter implementing the `Api`
 * contract will use `getSupabaseClient()` once the table mapping is agreed.
 */
export const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';

export const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ?? '';

function hasValue(value: string): boolean {
  return value.length > 0 && !value.includes('YOUR_') && !value.includes('example');
}

export function isSupabaseConfigured(): boolean {
  return hasValue(supabaseUrl) && hasValue(supabasePublishableKey);
}

let client: SupabaseClient | null = null;

/** Returns null while unconfigured so the app keeps working in mock/http mode. */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabasePublishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Lets tests and future auth wiring rebuild the singleton. */
export function resetSupabaseClient(): void {
  client = null;
}

export const PRODUCT_PHOTO_BUCKET = 'product-photos';

/** Uploads a photo to the public bucket and returns the URL to store in products.image_url. */
export async function uploadProductPhoto(file: File, path?: string): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const name = (path ?? `${crypto.randomUUID()}-${file.name}`).replace(/[^a-zA-Z0-9._/-]/g, '-');
  const { error } = await supabase.storage.from(PRODUCT_PHOTO_BUCKET).upload(name, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw new Error(`Supabase photo upload: ${error.message}`);
  return supabase.storage.from(PRODUCT_PHOTO_BUCKET).getPublicUrl(name).data.publicUrl;
}
