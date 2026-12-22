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
      .select('id, rating_avg, review_count')
      .eq('user_id', user.id)
      .single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const { data: reviews, error } = await sb()
      .from('reviews')
      .select('*, users(full_name, avatar_url), orders(order_number, pickup_date, return_date), vehicles(make, model)')
      .eq('merchant_id', merchant.id)
      .order('created_at', { ascending: false });

    if (error) return fail(400, 'QUERY_FAILED', error.message);

    const rows = (reviews ?? []) as { rating_overall: number; reply: string | null }[];
    const replied = rows.filter(r => r.reply).length;
    const unreplied = rows.length - replied;

    // 评分分布
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of rows) {
      const k = Math.round(Number(r.rating_overall));
      if (k >= 1 && k <= 5) distribution[k] = (distribution[k] ?? 0) + 1;
    }

    return ok({
      summary: {
        rating_avg: merchant.rating_avg,
        review_count: merchant.review_count,
        replied,
        unreplied,
        distribution,
      },
      reviews: reviews ?? [],
    });
  } catch (e) { return errUnhandled(e); }
}
