import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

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

    const body = await req.json().catch(() => ({})) as { omiseTransferId?: string };
    const { data, error } = await sb()
      .from('settlements')
      .update({ status: 'paid', paid_at: new Date().toISOString(), omise_transfer_id: body.omiseTransferId ?? null })
      .eq('id', id)
      .select()
      .single();
    if (error) return fail(400, 'UPDATE_FAILED', error.message);
    return ok(data);
  } catch (e) { return errUnhandled(e); }
}
