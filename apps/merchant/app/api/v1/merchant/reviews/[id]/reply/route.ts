import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

interface Body {
  reply: string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '无权访问');

    const body = (await req.json()) as Body;
    if (!body.reply?.trim()) return fail(400, 'MISSING_REPLY', '回复内容不能为空');
    if (body.reply.length > 500) return fail(400, 'REPLY_TOO_LONG', '回复不能超过 500 字');

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const { data: review } = await sb()
      .from('reviews')
      .select('id, merchant_id')
      .eq('id', id)
      .single();

    if (!review) return fail(404, 'NOT_FOUND', '评价不存在');
    if (review.merchant_id !== merchant.id) return fail(403, 'FORBIDDEN', '无权回复此评价');

    const { data: updated, error } = await sb()
      .from('reviews')
      .update({ reply: body.reply.trim(), replied_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) return fail(400, 'UPDATE_FAILED', error.message);
    return ok(updated);
  } catch (e) { return errUnhandled(e); }
}
