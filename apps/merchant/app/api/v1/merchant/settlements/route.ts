import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '无权访问');

    const { data: merchant } = await sb().from('merchants').select('id, balance_due').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const [settlements, completedOrders] = await Promise.all([
      sb().from('settlements').select('*').eq('merchant_id', merchant.id).order('created_at', { ascending: false }),
      sb().from('orders').select('id, order_number, total_amount, commission_amount, merchant_payout, status, pickup_date, return_date, created_at')
        .eq('merchant_id', merchant.id).eq('status', 'completed').order('created_at', { ascending: false }),
    ]);

    return ok({
      balance_due: merchant.balance_due,
      settlements: settlements.data ?? [],
      pending_orders: completedOrders.data ?? [],
    });
  } catch (e) { return errUnhandled(e); }
}
