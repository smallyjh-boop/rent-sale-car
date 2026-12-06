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

    const status = req.nextUrl.searchParams.get('status');
    let q = sb()
      .from('orders')
      .select('*, vehicles(make, model, license_plate), merchants(business_name, business_name_en), users(full_name, email), deposits(*)')
      .eq('status', 'disputed')
      .order('updated_at', { ascending: true });
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) { return errUnhandled(e); }
}
