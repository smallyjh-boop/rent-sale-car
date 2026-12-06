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

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const { data, error } = await sb()
      .from('orders')
      .select('*, vehicles(make, model, year, license_plate), users(full_name, phone)')
      .eq('merchant_id', merchant.id)
      .order('created_at', { ascending: false });
    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) { return errUnhandled(e); }
}
