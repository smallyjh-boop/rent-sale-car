import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const { error } = await sb()
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) return fail(400, 'UPDATE_FAILED', error.message);
    return ok({ success: true });
  } catch (e) {
    return errUnhandled(e);
  }
}
