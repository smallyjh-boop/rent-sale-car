import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const body = await req.json() as { voucherCode: string; type: 'pickup' | 'return' };
    if (!body.voucherCode || !['pickup', 'return'].includes(body.type)) {
      return fail(400, 'INVALID_INPUT', 'voucherCode 和 type(pickup/return) 必填');
    }

    const { data: order } = await sb()
      .from('orders')
      .select('id, user_id, voucher_code, status')
      .eq('voucher_code', body.voucherCode)
      .single();

    if (!order) return fail(404, 'NOT_FOUND', '凭证码无效');
    if (order.user_id !== user.id) return fail(403, 'FORBIDDEN', '此订单不属于当前用户');

    if (body.type === 'pickup') {
      if (order.status !== 'confirmed') return fail(400, 'INVALID_STATUS', '订单未确认，无法取车');
      await sb().from('orders').update({ status: 'picked_up' }).eq('id', order.id);
      return ok({ type: 'pickup', status: 'picked_up' });
    }

    // return
    if (!['picked_up', 'in_progress'].includes(order.status)) return fail(400, 'INVALID_STATUS', '订单未取车，无法还车');
    await sb().from('orders').update({ status: 'returned' }).eq('id', order.id);
    return ok({ type: 'return', status: 'returned' });
  } catch (e) { return errUnhandled(e); }
}
