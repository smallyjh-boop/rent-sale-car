import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

interface Body {
  billMonth?: string;   // YYYY-MM，默认上个月
  merchantId?: string;  // 指定商户，不传则全部
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'admin' && role !== 'super_admin') return fail(403, 'FORBIDDEN', '无权访问');

    const body = (await req.json().catch(() => ({}))) as Body;

    // 默认上个月
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const billMonth = body.billMonth ?? `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;

    const monthStart = billMonth + '-01T00:00:00Z';
    const nextMonth = new Date(`${billMonth}-01`);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const monthEnd = nextMonth.toISOString().slice(0, 10) + 'T00:00:00Z';

    // 查该月待收佣金（pending/overdue 状态）
    let q = sb().from('commission_ledger')
      .select('merchant_id, commission_amount, status')
      .in('status', ['pending', 'overdue'])
      .gte('created_at', monthStart)
      .lt('created_at', monthEnd);

    if (body.merchantId) q = q.eq('merchant_id', body.merchantId);

    const { data: ledger, error } = await q;
    if (error) return fail(400, 'QUERY_FAILED', error.message);

    if (!ledger || ledger.length === 0) {
      return ok({ billMonth, generated: 0, message: '该月无待收佣金' });
    }

    // 按商户聚合
    const byMerchant = new Map<string, { count: number; total: number }>();
    for (const row of ledger) {
      const cur = byMerchant.get(row.merchant_id) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(row.commission_amount);
      byMerchant.set(row.merchant_id, cur);
    }

    // 次月 7 日到期
    const due = new Date(nextMonth);
    due.setDate(7);
    const bills = [];
    for (const [merchantId, summary] of byMerchant) {
      const { data: bill } = await sb().from('merchant_bills').upsert({
        merchant_id: merchantId,
        bill_month: billMonth,
        order_count: summary.count,
        total_commission: summary.total,
        status: 'unpaid',
        due_date: due.toISOString().slice(0, 10),
      }, { onConflict: 'merchant_id,bill_month' }).select().single();

      if (bill) bills.push(bill);
    }

    return ok({ billMonth, generated: bills.length, bills });
  } catch (e) { return errUnhandled(e); }
}
