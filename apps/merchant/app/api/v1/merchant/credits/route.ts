import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '无权访问');

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const [credits, txs] = await Promise.all([
      sb().from('merchant_credits').select('*').eq('merchant_id', merchant.id).maybeSingle(),
      sb().from('merchant_credit_transactions').select('*').eq('merchant_id', merchant.id)
        .order('created_at', { ascending: false }).limit(30),
    ]);

    return ok({
      credits: credits.data ?? {
        credit_balance: 0, deposit_held: 0,
        total_topped_up: 0, low_balance_threshold: 3000, auto_suspended: false,
      },
      transactions: txs.data ?? [],
    });
  } catch (e) { return errUnhandled(e); }
}
