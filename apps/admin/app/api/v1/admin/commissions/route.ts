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

    const [ledger, bills, tiers] = await Promise.all([
      sb().from('commission_ledger')
        .select('*, merchants(business_name, business_name_en, city)')
        .order('created_at', { ascending: false })
        .limit(200),
      sb().from('merchant_bills').select('*, merchants(business_name)')
        .order('bill_month', { ascending: false }).limit(50),
      sb().from('commission_tiers').select('*').order('min_monthly_orders'),
    ]);

    const rows = (ledger.data ?? []) as { status: string; commission_amount: number; channel: string | null }[];
    const byChannel: Record<string, number> = {};
    let total = 0, pending = 0, collected = 0;
    for (const r of rows) {
      const amt = Number(r.commission_amount);
      total += amt;
      if (r.status === 'collected') collected += amt;
      else pending += amt;
      const ch = r.channel ?? 'unknown';
      byChannel[ch] = (byChannel[ch] ?? 0) + amt;
    }

    return ok({
      summary: { total, pending, collected, byChannel },
      ledger: ledger.data ?? [],
      bills: bills.data ?? [],
      tiers: tiers.data ?? [],
    });
  } catch (e) { return errUnhandled(e); }
}
