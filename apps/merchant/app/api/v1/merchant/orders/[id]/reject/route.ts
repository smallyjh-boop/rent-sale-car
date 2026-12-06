import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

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

    const body = await req.json().catch(() => ({})) as { reason?: string };

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const { data: order } = await sb()
      .from('orders').select('id, merchant_id, status').eq('id', id).single();
    if (!order || order.merchant_id !== merchant.id) return fail(404, 'NOT_FOUND', '订单不存在');
    if (order.status !== 'pending_payment') return fail(400, 'INVALID_STATUS', '当前状态不可拒绝');

    const { data: updated, error } = await sb()
      .from('orders')
      .update({ status: 'cancelled', cancelled_reason: body.reason ?? 'merchant_rejected' })
      .eq('id', id).select().single();
    if (error) return fail(400, 'UPDATE_FAILED', error.message);

    await sb().rpc('release_expired_locks');
    return ok(updated);
  } catch (e) { return errUnhandled(e); }
}
