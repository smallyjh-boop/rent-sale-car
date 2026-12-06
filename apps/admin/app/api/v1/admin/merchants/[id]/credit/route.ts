import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'admin' && role !== 'super_admin') return fail(403, 'FORBIDDEN', '无权访问');

    const [credits, txs] = await Promise.all([
      sb().from('merchant_credits').select('*').eq('merchant_id', id).maybeSingle(),
      sb().from('merchant_credit_transactions').select('*').eq('merchant_id', id)
        .order('created_at', { ascending: false }).limit(50),
    ]);

    return ok({
      credits: credits.data ?? { credit_balance: 0, deposit_held: 0, total_topped_up: 0 },
      transactions: txs.data ?? [],
    });
  } catch (e) { return errUnhandled(e); }
}

/** 充值 / 调整额度 / 增加保证金 */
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

    const body = (await req.json()) as {
      type: 'topup' | 'deposit_add' | 'adjustment';
      amount: number;
      notes?: string;
    };
    if (!body.type || !body.amount) return fail(400, 'MISSING_FIELDS', 'type, amount 必填');
    if (body.amount <= 0) return fail(400, 'INVALID_AMOUNT', '金额必须大于 0');

    // 确保信用账户存在
    let { data: credits } = await sb().from('merchant_credits').select('*').eq('merchant_id', id).maybeSingle();
    if (!credits) {
      const { data: created } = await sb().from('merchant_credits')
        .insert({ merchant_id: id }).select().single();
      credits = created;
    }
    if (!credits) return fail(400, 'CREATE_FAILED', '无法创建信用账户');

    let newBalance = Number(credits.credit_balance);
    let newDeposit = Number(credits.deposit_held);
    let newToppedUp = Number(credits.total_topped_up);

    if (body.type === 'topup') {
      newBalance += body.amount;
      newToppedUp += body.amount;
    } else if (body.type === 'deposit_add') {
      newDeposit += body.amount;
    } else {
      newBalance += body.amount; // adjustment 可正可负
    }

    await sb().from('merchant_credits').update({
      credit_balance: newBalance,
      deposit_held: newDeposit,
      total_topped_up: newToppedUp,
      auto_suspended: newBalance < Number(credits.low_balance_threshold),
      updated_at: new Date().toISOString(),
    }).eq('merchant_id', id);

    await sb().from('merchant_credit_transactions').insert({
      merchant_id: id,
      type: body.type,
      amount: body.type === 'adjustment' ? body.amount : body.amount,
      balance_after: newBalance,
      notes: body.notes ?? null,
    });

    return ok({ credit_balance: newBalance, deposit_held: newDeposit });
  } catch (e) { return errUnhandled(e); }
}
