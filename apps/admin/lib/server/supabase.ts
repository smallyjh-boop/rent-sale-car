import { getServerClient } from '@repo/database';
import type { SupabaseClient } from '@supabase/supabase-js';

let cached: SupabaseClient | null = null;

/** 服务端单例（service role，仅用于 API 路由内部） */
export function sb(): SupabaseClient {
  if (!cached) cached = getServerClient();
  return cached;
}
