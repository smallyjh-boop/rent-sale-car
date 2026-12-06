import { getServerClient } from '@repo/database';
import type { SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null = null;

export function sb(): SupabaseClient {
  if (!cached) cached = getServerClient();
  return cached;
}
