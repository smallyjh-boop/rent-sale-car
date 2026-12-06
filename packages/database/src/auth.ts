import type { SupabaseClient, User } from '@supabase/supabase-js';

export interface AuthUser extends User {}

/** 从 Request 的 Authorization header 解析 Supabase JWT 并返回用户 */
export async function getUserFromRequest(
  client: SupabaseClient,
  req: Request,
): Promise<AuthUser | null> {
  const auth = req.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  const token = auth.slice('Bearer '.length).trim();
  if (!token) return null;

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/** 获取请求用户的 role（用于 Admin/商户权限判断） */
export async function getUserRole(
  client: SupabaseClient,
  userId: string,
): Promise<'user' | 'merchant' | 'admin' | 'super_admin' | null> {
  const { data } = await client
    .from('users')
    .select('role')
    .eq('id', userId)
    .single();
  return data?.role ?? null;
}
