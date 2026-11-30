import { createClient } from '@supabase/supabase-js';
import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Reads a runtime environment variable from Node `process.env` or Cloudflare Worker context `env`.
 * Returns undefined when absent — never supplies hardcoded fallback credentials.
 */
export async function getStrictRuntimeEnv(name) {
  if (process.env[name]) return process.env[name];
  try {
    const ctx = await getCloudflareContext({ async: true });
    if (ctx?.env?.[name]) return ctx.env[name];
  } catch (_) {}
  return undefined;
}

/**
 * Creates a strict admin Supabase client from real runtime environment variables only:
 * - No hardcoded URL or key fallbacks
 * - No silent downgrade from SUPABASE_SERVICE_ROLE_KEY to anon key
 */
export async function createStrictAdminSupabase() {
  const url =
    (await getStrictRuntimeEnv('NEXT_PUBLIC_SUPABASE_URL')) ||
    (await getStrictRuntimeEnv('NEXT_PUBLIC_VITE_SUPABASE_URL')) ||
    (await getStrictRuntimeEnv('SUPABASE_URL'));

  const serviceRoleKey = await getStrictRuntimeEnv('SUPABASE_SERVICE_ROLE_KEY');

  const missing = [];
  if (!url) missing.push('NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_VITE_SUPABASE_URL / SUPABASE_URL');
  if (!serviceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (missing.length > 0) {
    throw new Error(`Missing required Supabase environment variable(s): ${missing.join(', ')}`);
  }

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
