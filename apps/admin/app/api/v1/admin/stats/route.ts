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

    const [merchants, orders, vehicles, users] = await Promise.all([
      sb().from('merchants').select('id, status, city', { count: 'exact' }),
      sb().from('orders').select('id, status, total_amount, commission_amount, created_at', { count: 'exact' }),
      sb().from('vehicles').select('id', { count: 'exact' }),
      sb().from('users').select('id', { count: 'exact' }),
    ]);

    const orderRows = (orders.data ?? []) as { status: string; total_amount: number; commission_amount: number }[];
    const gmv = orderRows.reduce((s, o) => s + Number(o.total_amount), 0);
    const commission = orderRows.reduce((s, o) => s + Number(o.commission_amount), 0);

    return ok({
      merchants: { total: merchants.count ?? 0, byStatus: merchants.data ?? [] },
      vehicles: { total: vehicles.count ?? 0 },
      users: { total: users.count ?? 0 },
      orders: {
        total: orders.count ?? 0,
        gmv,
        commission,
        byStatus: orderRows.reduce<Record<string, number>>((acc, o) => {
          acc[o.status] = (acc[o.status] ?? 0) + 1;
          return acc;
        }, {}),
      },
    });
  } catch (e) { return errUnhandled(e); }
}
