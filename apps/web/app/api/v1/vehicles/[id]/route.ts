import type { NextRequest } from 'next/server';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { data, error } = await sb()
      .from('vehicles')
      .select(
        `*, merchants!inner(id, business_name, business_name_en, city, address,
          address_lat, address_lng, phone, line_id, rating_avg, review_count, logo_url)`,
      )
      .eq('id', id)
      .eq('status', 'active')
      .single();

    if (error || !data) return fail(404, 'NOT_FOUND', 'Vehicle not found');
    return ok(data);
  } catch (e) {
    return errUnhandled(e);
  }
}
