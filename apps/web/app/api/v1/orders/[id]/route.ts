import type { NextRequest } from 'next/server';
import { getUserFromRequest } from '@repo/database';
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

    const { data, error } = await sb()
      .from('orders')
      .select('*, vehicles(*), merchants(*), deposits(*), handover_records(*)')
      .eq('id', id)
      .single();

    if (error || !data) return fail(404, 'NOT_FOUND', '订单不存在');
    if (data.user_id !== user.id) {
      // 商户也可以查自己的订单
      const merchantId = await sb()
        .from('merchants')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (data.merchant_id !== merchantId.data?.id) {
        return fail(403, 'FORBIDDEN', '无权查看此订单');
      }
    }

    return ok(data);
  } catch (e) {
    return errUnhandled(e);
  }
}
