import type { NextRequest } from 'next/server';
import { sb } from '@/lib/server/supabase';
import { ok, fail, errUnhandled } from '@/lib/api/response';

interface VehicleRow {
  id: string;
  category: string;
  sub_category: string | null;
  make: string;
  model: string;
  year: number;
  daily_rate: number;
  weekly_rate: number | null;
  monthly_rate: number | null;
  deposit_amount: number;
  images: string[];
  features: string[];
  transmission: string | null;
  engine_cc: number | null;
  seats: number;
  merchants: {
    id: string;
    business_name: string;
    business_name_en: string | null;
    city: string;
    rating_avg: number;
    review_count: number;
  };
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') ?? '1') || 1);
    const limit = Math.min(50, Math.max(1, Number(sp.get('limit') ?? '20') || 20));
    const city = sp.get('city');
    const category = sp.get('category');
    const subCategory = sp.get('subCategory');
    const q = sp.get('q');
    const minPrice = sp.get('minPrice');
    const maxPrice = sp.get('maxPrice');
    const pickupDate = sp.get('pickupDate');
    const returnDate = sp.get('returnDate');
    const sort = sp.get('sort') ?? 'price_asc';

    let query = sb()
      .from('vehicles')
      .select(
        `id, category, sub_category, make, model, year, daily_rate, weekly_rate,
         monthly_rate, deposit_amount, images, features, transmission, engine_cc, seats,
         merchants!inner(id, business_name, business_name_en, city, rating_avg, review_count)`,
        { count: 'exact' },
      )
      .eq('status', 'active')
      .eq('merchants.status', 'approved');

    if (city) query = query.eq('merchants.city', city);
    if (category) query = query.eq('category', category);
    if (subCategory) query = query.eq('sub_category', subCategory);
    if (q) query = query.or(`make.ilike.%${q}%,model.ilike.%${q}%`);
    if (minPrice) query = query.gte('daily_rate', Number(minPrice));
    if (maxPrice) query = query.lte('daily_rate', Number(maxPrice));

    if (pickupDate && returnDate) {
      query = query.not('vehicle_availability', 'is_available', 'eq.false');
    }

    const orderMap: Record<string, { col: string; asc: boolean }> = {
      price_asc: { col: 'daily_rate', asc: true },
      price_desc: { col: 'daily_rate', asc: false },
      newest: { col: 'created_at', asc: false },
    };
    if (sort === 'rating') query = query.order('rating_avg', { foreignTable: 'merchants', ascending: false });
    else {
      const o = orderMap[sort] ?? orderMap['price_asc']!;
      query = query.order(o.col, { ascending: o.asc });
    }

    const from = (page - 1) * limit;
    const { data, error, count } = await query.range(from, from + limit - 1);

    if (error) return fail(400, 'QUERY_FAILED', error.message);

    const rows = (data ?? []) as unknown as VehicleRow[];
    return ok(rows, { page, limit, total: count ?? 0 });
  } catch (e) {
    return errUnhandled(e);
  }
}
