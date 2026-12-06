import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

interface Body {
  method: 'cash_merchant' | 'bank_transfer_merchant';
  amount: number;
  slipUrl?: string;
}

/** 商户确认收到线下余款 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '仅商户可确认线下收款');

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const body = (await req.json()) as Body;
    if (!body.method || !body.amount) return fail(400, 'MISSING_FIELDS', 'method, amount 必填');

    const { data: order } = await sb()
      .from('orders')
      .select('id, merchant_id, status, offline_amount, offline_payment_confirmed')
      .eq('id', id)
      .single();

    if (!order) return fail(404, 'NOT_FOUND', '订单不存在');
    if (order.merchant_id !== merchant.id) return fail(403, 'FORBIDDEN', '无权操作此订单');
    if (order.offline_payment_confirmed) return fail(400, 'ALREADY_CONFIRMED', '线下收款已确认');

    await sb().from('order_payments').insert({
      order_id: id,
      scope: 'offline',
      method: body.method,
      amount: body.amount,
      status: 'completed',
      slip_url: body.slipUrl ?? null,
      paid_at: new Date().toISOString(),
    });

    await sb().from('orders')
      .update({ offline_payment_confirmed: true, offline_confirmed_at: new Date().toISOString() })
      .eq('id', id);

    return ok({ confirmed: true, amount: body.amount, method: body.method });
  } catch (e) { return errUnhandled(e); }
}
