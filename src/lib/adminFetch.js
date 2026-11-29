import { supabase } from '@/api/supabaseClient';

/**
 * Builds request headers including the logged-in admin's Supabase JWT.
 */
export async function getAdminAuthHeaders(extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
  } catch {}

  return headers;
}
