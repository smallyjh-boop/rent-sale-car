import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

interface Body {
  decision: 'approve' | 'reject';
  note?: string;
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
    if (role !== 'admin' && role !== 'super_admin') return fail(403, 'FORBIDDEN', '无权访问');

    const body = (await req.json()) as Body;
    if (!['approve', 'reject'].includes(body.decision)) return fail(400, 'INVALID_DECISION', 'decision 必须是 approve/reject');

    const { data: verif } = await sb()
      .from('offline_payment_verifications')
      .select('id, order_id, order_payment_id, status, amount')
      .eq('id', id)
      .single();

    if (!verif) return fail(404, 'NOT_FOUND', '核验记录不存在');
    if (verif.status !== 'pending') return fail(400, 'ALREADY_REVIEWED', '该记录已审核');

    const approved = body.decision === 'approve';

    // 更新核验记录
    await sb().from('offline_payment_verifications').update({
      status: approved ? 'verified' : 'rejected',
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
      review_note: body.note ?? null,
    }).eq('id', id);

    // 更新支付记录
    await sb().from('order_payments').update({
      status: approved ? 'completed' : 'failed',
      slip_verified: approved,
      verified_by: user.id,
      verified_at: new Date().toISOString(),
      rejection_reason: approved ? null : (body.note ?? '凭证核验未通过'),
      paid_at: approved ? new Date().toISOString() : null,
    }).eq('id', verif.order_payment_id);

    if (approved) {
      // 订单确认 + 记佣金
      await sb().from('orders')
        .update({ status: 'confirmed', payment_status: 'paid' })
        .eq('id', verif.order_id);

      await sb().rpc('record_commission', {
        p_order_id: verif.order_id,
        p_channel: 'online_deposit',
      });
    }

    return ok({ decision: body.decision, orderId: verif.order_id });
  } catch (e) { return errUnhandled(e); }
}
