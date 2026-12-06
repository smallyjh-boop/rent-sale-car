import type { NextRequest } from 'next/server';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const from = req.nextUrl.searchParams.get('from');
    const to = req.nextUrl.searchParams.get('to');

    let q = sb()
      .from('vehicle_availability')
      .select('date, is_available')
      .eq('vehicle_id', id)
      .order('date', { ascending: true });
    if (from) q = q.gte('date', from);
    if (to) q = q.lte('date', to);

    const { data, error } = await q;
    if (error) return fail(400, 'QUERY_FAILED', error.message);
    return ok(data ?? []);
  } catch (e) {
    return errUnhandled(e);
  }
}
