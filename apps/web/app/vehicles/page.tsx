'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { Badge, Button } from '@repo/ui';
import { formatTHB, VEHICLE_CATEGORIES } from '@repo/shared';
import { SiteHeader } from '@/components/site-header';

interface VehicleCard {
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
  merchants: { id: string; business_name: string; business_name_en: string | null; city: string; rating_avg: number; review_count: number };
}

export default function VehiclesPage() {
  const router = useRouter();
  const sp = useSearchParams();
  const [vehicles, setVehicles] = useState<VehicleCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    ['city', 'category', 'pickupDate', 'returnDate'].forEach(k => {
      const v = sp.get(k);
      if (v) params.set(k, v);
    });
    params.set('page', String(page));
    params.set('limit', '20');

    apiFetch<VehicleCard[]>(`/vehicles?${params.toString()}`)
      .then(d => { setVehicles(d); setTotal(d.length); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [sp, page]);

  function openVehicle(id: string) {
    const params = new URLSearchParams();
    const pickup = sp.get('pickupDate');
    const ret = sp.get('returnDate');
    if (pickup) params.set('pickupDate', pickup);
    if (ret) params.set('returnDate', ret);
    router.push(`/vehicles/${id}?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-600">找到 {total} 辆车</p>
          <div className="flex gap-2">
            {VEHICLE_CATEGORIES.map(c => (
              <Badge key={c.code} tone={sp.get('category') === c.code ? 'info' : 'neutral'}>
                {c.nameZh}
              </Badge>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="py-20 text-center text-slate-500">未找到符合条件的车辆</div>
        ) : (
          <div className="grid gap-4">
            {vehicles.map(v => (
              <div key={v.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex gap-4">
                  <div className="w-40 h-32 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {v.images && v.images.length > 0 ? (
                      <img src={v.images[0]} alt={`${v.make} ${v.model}`} className="object-cover w-full h-full" />
                    ) : (
                      <span className="text-3xl">{v.category === 'motorcycle' ? '🏍️' : '🚗'}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-lg">
                      {v.make} {v.model} <span className="text-sm text-slate-500">({v.year})</span>
                    </h3>
                    <p className="text-sm text-slate-600">
                      {v.merchants?.business_name || v.merchants?.business_name_en}
                    </p>
                    <div className="flex gap-2 mt-1">
                      <Badge tone="neutral">{v.category === 'motorcycle' ? '🏍️ 摩托车' : '🚗 汽车'}</Badge>
                      {v.transmission && <Badge tone="info">{v.transmission === 'auto' ? '自动挡' : '手动挡'}</Badge>}
                      {v.engine_cc && <Badge tone="neutral">{v.engine_cc}cc</Badge>}
                      {v.seats && <Badge tone="neutral">{v.seats}座</Badge>}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-yellow-500">★</span>
                      <span className="text-sm">{v.merchants?.rating_avg.toFixed(1)} ({v.merchants?.review_count} 评价)</span>
                    </div>
                  </div>
                  <div className="flex flex-col justify-between items-end min-w-[140px]">
                    <div className="text-right">
                      <p className="text-2xl font-bold text-brand-600">{formatTHB(v.daily_rate)}</p>
                      <p className="text-xs text-slate-500">/ 天</p>
                      <p className="text-xs text-slate-500 mt-1">押金 {formatTHB(v.deposit_amount)}</p>
                    </div>
                    <Button size="sm" onClick={() => openVehicle(v.id)}>查看详情</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {vehicles.length > 0 && (
          <div className="flex justify-center gap-4 mt-6">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>上一页</Button>
            <span className="py-2 text-sm">第 {page} 页</span>
            <Button variant="outline" size="sm" disabled={vehicles.length < 20} onClick={() => setPage(p => p + 1)}>下一页</Button>
          </div>
        )}
      </div>
    </div>
  );
}
