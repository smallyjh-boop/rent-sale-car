import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const { data, error } = await sb()
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) {
    return errUnhandled(e);
  }
}
