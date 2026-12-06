import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

interface ResolveBody {
  resolution: 'refund_full' | 'refund_partial' | 'reject';
  refundAmount?: number;
  decisionNote: string;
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

    const body = await req.json() as ResolveBody;
    if (!['refund_full', 'refund_partial', 'reject'].includes(body.resolution)) {
      return fail(400, 'INVALID_RESOLUTION', 'resolution 必须是 refund_full/refund_partial/reject');
    }
    if (!body.decisionNote) return fail(400, 'MISSING_FIELDS', 'decisionNote 必填');

    const { data: order } = await sb()
      .from('orders').select('id, status, deposit_amount').eq('id', id).single();
    if (!order || order.status !== 'disputed') return fail(404, 'NOT_FOUND', '争议订单不存在');

    // 更新订单状态
    const newStatus = body.resolution === 'reject' ? 'completed' : 'refunded';
    const { error } = await sb()
      .from('orders')
      .update({ status: newStatus, notes: body.decisionNote })
      .eq('id', id);
    if (error) return fail(400, 'UPDATE_FAILED', error.message);

    // 更新押金状态
    if (body.resolution === 'refund_full') {
      await sb().from('deposits')
        .update({ status: 'returned', returned_at: new Date().toISOString() })
        .eq('order_id', id);
    } else if (body.resolution === 'refund_partial' && body.refundAmount !== undefined) {
      const deduction = order.deposit_amount - body.refundAmount;
      await sb().from('deposits')
        .update({ status: 'partially_returned', deduction_amount: deduction, deduction_reason: body.decisionNote, returned_at: new Date().toISOString() })
        .eq('order_id', id);
    }

    return ok({ resolution: body.resolution, refundAmount: body.refundAmount ?? order.deposit_amount });
  } catch (e) { return errUnhandled(e); }
}
