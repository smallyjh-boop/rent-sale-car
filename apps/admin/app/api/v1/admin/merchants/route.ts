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
    let q = sb().from('merchants').select('*, users(email, phone)').order('created_at', { ascending: false });
    if (status) q = q.eq('status', status);
    const { data, error } = await q;
    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) { return errUnhandled(e); }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'admin' && role !== 'super_admin') return fail(403, 'FORBIDDEN', '无权访问');

    const body = await req.json() as { id: string; status: string };
    if (!body.id || !body.status) return fail(400, 'MISSING_FIELDS', 'id, status 必填');

    const { data, error } = await sb()
      .from('merchants')
      .update({ status: body.status, approved_at: body.status === 'approved' ? new Date().toISOString() : null })
      .eq('id', body.id)
      .select()
      .single();
    if (error) return fail(400, 'UPDATE_FAILED', error.message);
    return ok(data);
  } catch (e) { return errUnhandled(e); }
}
