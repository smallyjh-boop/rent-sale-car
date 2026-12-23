import type { NextRequest } from 'next/server';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

interface ReviewRow {
  id: string;
  rating_vehicle: number | null;
  rating_service: number | null;
  rating_overall: number;
  comment: string | null;
  reply: string | null;
  replied_at: string | null;
  images: string[];
  created_at: string;
  users: { full_name: string; avatar_url: string | null } | null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') ?? '1') || 1);
    const limit = Math.min(20, Math.max(1, Number(sp.get('limit') ?? '5') || 5));

    // 取车辆所属商户，用于展示商家评分
    const { data: vehicle } = await sb()
      .from('vehicles')
      .select('id, merchant_id, merchants(rating_avg, review_count)')
      .eq('id', id)
      .single();

    if (!vehicle) return fail(404, 'NOT_FOUND', '车辆不存在');

    const from = (page - 1) * limit;
    const { data, error, count } = await sb()
      .from('reviews')
      .select('id, rating_vehicle, rating_service, rating_overall, comment, reply, replied_at, images, created_at, users(full_name, avatar_url)', { count: 'exact' })
      .eq('vehicle_id', id)
      .order('created_at', { ascending: false })
      .range(from, from + limit - 1);

    if (error) return fail(400, 'QUERY_FAILED', error.message);

    const rows = (data ?? []) as unknown as ReviewRow[];
    const total = count ?? 0;
    const sum = rows.reduce((s, r) => s + Number(r.rating_overall), 0);
    const avg = rows.length ? Math.round((sum / rows.length) * 10) / 10 : 0;

    // 评分分布（基于当前返回的样本，前端可接受）
    const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of rows) {
      const k = Math.round(Number(r.rating_overall));
      if (k >= 1 && k <= 5) distribution[k] = (distribution[k] ?? 0) + 1;
    }

    const merchant = (vehicle as unknown as { merchants: { rating_avg: number; review_count: number } | null }).merchants;

    return ok({
      reviews: rows,
      pagination: { page, limit, total, hasMore: from + limit < total },
      average: avg,
      distribution,
      merchantRating: merchant?.rating_avg ?? 0,
      merchantReviewCount: merchant?.review_count ?? 0,
    });
  } catch (e) { return errUnhandled(e); }
}
