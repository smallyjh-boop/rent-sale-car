import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

interface ReviewBody {
  ratingVehicle?: number;
  ratingService?: number;
  ratingOverall: number;
  comment?: string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');

    const body = (await req.json()) as ReviewBody;
    if (!body.ratingOverall || body.ratingOverall < 1 || body.ratingOverall > 5) {
      return fail(400, 'INVALID_RATING', 'ratingOverall 必须在 1-5');
    }

    const { data: order } = await sb()
      .from('orders')
      .select('id, user_id, merchant_id, vehicle_id, status')
      .eq('id', id)
      .single();
    if (!order) return fail(404, 'NOT_FOUND', '订单不存在');
    if (order.user_id !== user.id) return fail(403, 'FORBIDDEN', '无权评价');
    if (order.status !== 'completed') return fail(400, 'NOT_COMPLETED', '订单未完成，无法评价');

    const { data: review, error } = await sb()
      .from('reviews')
      .insert({
        order_id: id,
        user_id: user.id,
        merchant_id: order.merchant_id,
        vehicle_id: order.vehicle_id,
        rating_vehicle: body.ratingVehicle ?? null,
        rating_service: body.ratingService ?? null,
        rating_overall: body.ratingOverall,
        comment: body.comment ?? null,
      })
      .select()
      .single();

    if (error) return fail(400, 'REVIEW_FAILED', error.message);
    return ok(review);
  } catch (e) {
    return errUnhandled(e);
  }
}
