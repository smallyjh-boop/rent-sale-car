import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

interface HandoverBody {
  type: 'pickup' | 'return';
  mileage?: number;
  fuelLevel?: number;
  damages?: string[];
  photos?: string[];
  userSignatureUrl?: string;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '无权访问');

    const body = await req.json() as HandoverBody;
    if (!body.type || !['pickup', 'return'].includes(body.type)) {
      return fail(400, 'INVALID_TYPE', 'type 必须是 pickup 或 return');
    }

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const { data: order } = await sb()
      .from('orders').select('id, merchant_id, status').eq('id', id).single();
    if (!order || order.merchant_id !== merchant.id) return fail(404, 'NOT_FOUND', '订单不存在');

    // 取车：confirmed → picked_up
    if (body.type === 'pickup') {
      if (order.status !== 'confirmed') return fail(400, 'INVALID_STATUS', '订单未确认，无法取车');
      const { data: updated, error } = await sb()
        .from('orders').update({ status: 'picked_up' }).eq('id', id).select().single();
      if (error) return fail(400, 'UPDATE_FAILED', error.message);
      // 写交接记录
      await sb().from('handover_records').insert({
        order_id: id, type: 'pickup',
        mileage: body.mileage ?? null, fuel_level: body.fuelLevel ?? null,
        damages: body.damages ?? [], photos: body.photos ?? [],
        user_signature_url: body.userSignatureUrl ?? null, recorded_by: user.id,
      });
      return ok(updated);
    }

    // 还车：picked_up/in_progress → returned
    if (!['picked_up', 'in_progress'].includes(order.status)) {
      return fail(400, 'INVALID_STATUS', '订单未取车，无法还车');
    }
    const { data: updated, error } = await sb()
      .from('orders').update({ status: 'returned' }).eq('id', id).select().single();
    if (error) return fail(400, 'UPDATE_FAILED', error.message);
    await sb().from('handover_records').insert({
      order_id: id, type: 'return',
      mileage: body.mileage ?? null, fuel_level: body.fuelLevel ?? null,
      damages: body.damages ?? [], photos: body.photos ?? [],
      user_signature_url: body.userSignatureUrl ?? null, recorded_by: user.id,
    });
    return ok(updated);
  } catch (e) { return errUnhandled(e); }
}
