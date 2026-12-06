import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'admin' && role !== 'super_admin') return fail(403, 'FORBIDDEN', '无权访问');

    const status = req.nextUrl.searchParams.get('status');
    let q = sb()
      .from('settlements')
      .select('*, merchants(business_name, business_name_en, city)')
      .order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) { return errUnhandled(e); }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'admin' && role !== 'super_admin') return fail(403, 'FORBIDDEN', '无权访问');

    const body = await req.json() as { merchantId: string };
    if (!body.merchantId) return fail(400, 'MISSING_FIELDS', 'merchantId 必填');

    // 查商户
    const { data: merchant } = await sb()
      .from('merchants').select('id, balance_due').eq('id', body.merchantId).single();
    if (!merchant) return fail(404, 'NOT_FOUND', '商户不存在');

    // 查未结算的已完成订单
    const { data: orders } = await sb()
      .from('orders')
      .select('id, subtotal, commission_amount, merchant_payout, created_at')
      .eq('merchant_id', body.merchantId)
      .eq('status', 'completed');

    const orderList = orders ?? [];
    if (orderList.length === 0) return fail(400, 'NO_ORDERS', '该商户无已完成待结算订单');

    const gross = orderList.reduce((s, o) => s + Number(o.subtotal), 0);
    const commission = orderList.reduce((s, o) => s + Number(o.commission_amount), 0);
    const net = orderList.reduce((s, o) => s + Number(o.merchant_payout), 0);

    // 创建结算单
    const { data: settlement, error } = await sb()
      .from('settlements')
      .insert({
        merchant_id: body.merchantId,
        period_start: orderList[orderList.length - 1]?.created_at?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
        period_end: new Date().toISOString().slice(0, 10),
        order_count: orderList.length,
        gross_amount: gross,
        commission_amount: commission,
        net_amount: net,
        status: 'pending',
      })
      .select()
      .single();

    if (error) return fail(400, 'CREATE_FAILED', error.message);
    return ok(settlement);
  } catch (e) { return errUnhandled(e); }
}
