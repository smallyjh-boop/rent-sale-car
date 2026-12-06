import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { calcRefundRate } from '@repo/shared';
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

    const body = (await req.json().catch(() => ({}))) as { reason?: string };

    const { data: order, error } = await sb()
      .from('orders')
      .select('id, user_id, status, total_amount, pickup_date')
      .eq('id', id)
      .single();

    if (error || !order) return fail(404, 'NOT_FOUND', '订单不存在');
    if (order.user_id !== user.id) return fail(403, 'FORBIDDEN', '无权操作');
    if (!['pending_payment', 'confirmed'].includes(order.status)) {
      return fail(400, 'NOT_CANCELLABLE', '当前状态不可取消');
    }

    const refundRate = calcRefundRate(new Date(order.pickup_date), new Date());
    const refundAmount = Math.round(order.total_amount * refundRate * 100) / 100;

    const { error: uErr } = await sb()
      .from('orders')
      .update({ status: 'cancelled', cancelled_reason: body.reason ?? null })
      .eq('id', id);
    if (uErr) return fail(400, 'CANCEL_FAILED', uErr.message);

    // 释放库存
    await sb().rpc('release_expired_locks');

    return ok({ refundAmount, refundRate });
  } catch (e) {
    return errUnhandled(e);
  }
}
