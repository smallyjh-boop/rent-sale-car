import type { NextRequest } from 'next/server';
import { getUserFromRequest, getUserRole } from '@repo/database';
import { ok, fail, errUnhandled } from '@/lib/api/response';
import { sb } from '@/lib/server/supabase';

function eachDate(start: string, end: string): string[] {
  const out: string[] = [];
  const s = new Date(start + 'T00:00:00Z');
  const e = new Date(end + 'T00:00:00Z');
  for (const d = new Date(s); d < e; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '无权访问');

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const vehicleId = req.nextUrl.searchParams.get('vehicleId');
    const from = req.nextUrl.searchParams.get('from') ?? new Date().toISOString().slice(0, 10);
    const to = req.nextUrl.searchParams.get('to') ?? new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);

    // 校验车辆归属
    const { data: vehicle } = await sb()
      .from('vehicles').select('id').eq('id', vehicleId ?? '').eq('merchant_id', merchant.id).single();
    if (!vehicle) return fail(404, 'VEHICLE_NOT_FOUND', '车辆不存在或无权访问');

    const { data, error } = await sb()
      .from('vehicle_availability')
      .select('date, is_available, locked_by_order')
      .eq('vehicle_id', vehicleId ?? '')
      .gte('date', from)
      .lte('date', to)
      .order('date', { ascending: true });
    if (error) return fail(400, 'QUERY_FAILED', error.message);

    return ok({ vehicleId, from, to, days: data ?? [] });
  } catch (e) { return errUnhandled(e); }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getUserFromRequest(sb(), req);
    if (!user) return fail(401, 'UNAUTHORIZED', '请先登录');
    const role = await getUserRole(sb(), user.id);
    if (role !== 'merchant') return fail(403, 'FORBIDDEN', '无权访问');

    const { data: merchant } = await sb().from('merchants').select('id').eq('user_id', user.id).single();
    if (!merchant) return fail(403, 'NO_MERCHANT', '未绑定租车行');

    const body = await req.json() as { vehicleId: string; startDate: string; endDate: string; isAvailable: boolean };
    if (!body.vehicleId || !body.startDate || !body.endDate) {
      return fail(400, 'MISSING_FIELDS', 'vehicleId, startDate, endDate 必填');
    }

    // 校验归属
    const { data: vehicle } = await sb()
      .from('vehicles').select('id').eq('id', body.vehicleId).eq('merchant_id', merchant.id).single();
    if (!vehicle) return fail(404, 'VEHICLE_NOT_FOUND', '车辆不存在或无权访问');

    // 生成日期区间，逐日 upsert
    const dates = eachDate(body.startDate, body.endDate);
    const rows = dates.map(d => ({ vehicle_id: body.vehicleId, date: d, is_available: body.isAvailable }));
    const { error } = await sb()
      .from('vehicle_availability')
      .upsert(rows, { onConflict: 'vehicle_id,date' });
    if (error) return fail(400, 'UPDATE_FAILED', error.message);

    return ok({ updated: rows.length });
  } catch (e) { return errUnhandled(e); }
}
