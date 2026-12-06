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

    const { data: merchant } = await sb()
      .from('merchants')
      .select('id, commission_rate, balance_due')
      .eq('user_id', user.id)
      .single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const [ledger, credits, bills] = await Promise.all([
      sb().from('commission_ledger')
        .select('*, orders(order_number, total_amount)')
        .eq('merchant_id', merchant.id)
        .order('created_at', { ascending: false })
        .limit(100),
      sb().from('merchant_credits').select('*').eq('merchant_id', merchant.id).maybeSingle(),
      sb().from('merchant_bills').select('*').eq('merchant_id', merchant.id)
        .order('bill_month', { ascending: false }).limit(12),
    ]);

    const rows = (ledger.data ?? []) as { status: string; commission_amount: number }[];
    const totalCommission = rows.reduce((s, r) => s + Number(r.commission_amount), 0);
    const pendingCommission = rows
      .filter(r => r.status === 'pending' || r.status === 'overdue')
      .reduce((s, r) => s + Number(r.commission_amount), 0);
    const collectedCommission = rows
      .filter(r => r.status === 'collected')
      .reduce((s, r) => s + Number(r.commission_amount), 0);

    return ok({
      commission_rate: merchant.commission_rate,
      summary: {
        total: totalCommission,
        pending: pendingCommission,
        collected: collectedCommission,
      },
      ledger: ledger.data ?? [],
      credits: credits.data ?? { credit_balance: 0, deposit_held: 0 },
      bills: bills.data ?? [],
    });
  } catch (e) { return errUnhandled(e); }
}
