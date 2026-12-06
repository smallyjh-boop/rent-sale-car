'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { useAuth } from '@/lib/auth/use-auth';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB, calcDays, calcRentalPrice } from '@repo/shared';
import type { Vehicle, Merchant } from '@repo/database';

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const sp = useSearchParams();
  const { user } = useAuth();

  const [vehicle, setVehicle] = useState<(Vehicle & { merchants: Merchant }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [pickupDate, setPickupDate] = useState(sp.get('pickupDate') ?? '');
  const [returnDate, setReturnDate] = useState(sp.get('returnDate') ?? '');
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<Vehicle & { merchants: Merchant }>(`/vehicles/${id}`)
      .then(d => { setVehicle(d); setLoading(false); })
      .catch(e => { console.error(e); setLoading(false); });
  }, [id]);

  const days = pickupDate && returnDate ? calcDays(new Date(pickupDate), new Date(returnDate)) : 0;
  const subtotal = vehicle && days > 0
    ? calcRentalPrice({ dailyRate: vehicle.daily_rate, weeklyRate: vehicle.weekly_rate, monthlyRate: vehicle.monthly_rate, days })
    : 0;

  async function book() {
    if (!user) { router.push('/login'); return; }
    if (!vehicle || !pickupDate || !returnDate) return;
    setBooking(true);
    setError('');
    try {
      await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({ vehicleId: vehicle.id, pickupDate, returnDate }),
      });
      router.push('/orders');
    } catch (e) {
      setError(e instanceof Error ? e.message : '预订失败');
      setBooking(false);
    }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!vehicle) return <div className="min-h-screen flex items-center justify-center text-slate-500">车辆不存在</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">泰北租车</h1>
          <Button variant="outline" size="sm" onClick={() => router.back()}>返回</Button>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>
              {vehicle.make} {vehicle.model} <span className="text-base text-slate-500">({vehicle.year})</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-6">
              <div className="w-64 h-48 rounded-xl bg-slate-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                {vehicle.images && vehicle.images.length > 0 ? (
                  <img src={vehicle.images[0]} alt={`${vehicle.make} ${vehicle.model}`} className="object-cover w-full h-full" />
                ) : (
                  <span className="text-6xl">{vehicle.category === 'motorcycle' ? '🏍️' : '🚗'}</span>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex gap-2 flex-wrap">
                  <Badge tone="info">{vehicle.category === 'motorcycle' ? '🏍️ 摩托车' : '🚗 汽车'}</Badge>
                  {vehicle.transmission && <Badge tone="neutral">{vehicle.transmission === 'auto' ? '自动挡' : '手动挡'}</Badge>}
                  {vehicle.engine_cc && <Badge tone="neutral">{vehicle.engine_cc}cc</Badge>}
                  {vehicle.seats && <Badge tone="neutral">{vehicle.seats}座</Badge>}
                  {vehicle.color && <Badge tone="neutral">{vehicle.color}</Badge>}
                </div>
                {vehicle.features.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium text-slate-700">配置</p>
                    <div className="flex gap-1 flex-wrap mt-1">
                      {vehicle.features.map(f => <Badge key={f} tone="success">{f}</Badge>)}
                    </div>
                  </div>
                )}
                <div className="pt-4">
                  <p className="text-sm text-slate-600">租车行</p>
                  <p className="font-medium">{vehicle.merchants.business_name || vehicle.merchants.business_name_en}</p>
                  <p className="text-sm text-slate-500">{vehicle.merchants.address}</p>
                  <p className="text-sm text-yellow-600">★ {vehicle.merchants.rating_avg.toFixed(1)} ({vehicle.merchants.review_count} 评价)</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>预订信息</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700">取车日期</label>
                <input type="date" value={pickupDate} onChange={e => setPickupDate(e.target.value)}
                  className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">还车日期</label>
                <input type="date" value={returnDate} onChange={e => setReturnDate(e.target.value)}
                  className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
            </div>

            {days > 0 && (
              <div className="rounded-lg bg-slate-50 p-4 space-y-1">
                <div className="flex justify-between text-sm"><span>租期</span><span>{days} 天</span></div>
                <div className="flex justify-between text-sm"><span>日租</span><span>{formatTHB(vehicle.daily_rate)}</span></div>
                <div className="flex justify-between font-semibold text-lg pt-2 border-t"><span>合计</span><span className="text-brand-600">{formatTHB(subtotal)}</span></div>
                <div className="flex justify-between text-sm text-slate-500"><span>押金（取车时收取，还车退还）</span><span>{formatTHB(vehicle.deposit_amount)}</span></div>
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button className="w-full" size="lg" onClick={book} loading={booking} disabled={days <= 0}>
              {user ? '立即预订' : '登录后预订'}
            </Button>
            <p className="text-xs text-slate-500 text-center">
              24小时前免费取消 ｜ 标准化保险 ｜ 押金透明
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
