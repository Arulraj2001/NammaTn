import { createServerSupabase } from '@/lib/serverSupabase';

function extractAccessToken(request) {
  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (bearer) return bearer;

  // Also check Supabase Auth cookies (`sb-<ref>-auth-token`) if present
  const cookieHeader = request.headers.get('cookie') || '';
  if (!cookieHeader) return '';

  for (const part of cookieHeader.split(';')) {
    const [rawName, ...rest] = part.trim().split('=');
    if (!rawName) continue;
    if (rawName.endsWith('-auth-token') || rawName === 'sb-access-token') {
      const val = decodeURIComponent(rest.join('='));
      if (rawName === 'sb-access-token') return val;
      try {
        const cleaned = val.startsWith('base64-')
          ? atob(val.slice(7))
          : val;
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed) && parsed[0]) return parsed[0];
        if (parsed?.access_token) return parsed.access_token;
      } catch {}
    }
  }
  return '';
}

/**
 * Verifies either an automation secret (AUTO_PUBLISH_SECRET / REVALIDATE_SECRET)
 * or a valid Supabase Auth JWT belonging to an admin user (`role === 'admin'`).
 */
export async function isAdminAuthorized(request) {
  const secret = process.env.AUTO_PUBLISH_SECRET || process.env.REVALIDATE_SECRET;
  const authHeader = request.headers.get('authorization') || '';
  const bearer = authHeader.replace(/^Bearer\s+/i, '').trim();
  const headerSecret = request.headers.get('x-admin-secret')?.trim();

  if (secret && (bearer === secret || headerSecret === secret)) {
    return true;
  }

  const token = extractAccessToken(request);
  if (!token) return false;

  const supabase = createServerSupabase();
  if (!supabase) return false;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return false;
    const role = data.user.app_metadata?.role || data.user.user_metadata?.role;
    return role === 'admin';
  } catch {
    return false;
  }
}
