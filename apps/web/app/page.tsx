'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@repo/ui';
import { CITIES } from '@repo/shared';

export default function HomePage() {
  const router = useRouter();
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [returnDate, setReturnDate] = useState('');

  function search() {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (category) params.set('category', category);
    if (pickupDate) params.set('pickupDate', pickupDate);
    if (returnDate) params.set('returnDate', returnDate);
    router.push(`/vehicles?${params.toString()}`);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-brand-50 to-white">
      <div className="mx-auto max-w-3xl px-4 py-20">
        <h1 className="text-4xl font-bold tracking-tight text-center">
          泰北租车 · 透明 可靠
        </h1>
        <p className="mt-3 text-center text-slate-600">
          清迈 · 清莱 · 拜县 · 夜丰颂 ｜ 标准化租车行，统一保险与押金
        </p>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700">城市</label>
              <select
                value={city} onChange={e => setCity(e.target.value)}
                className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="">全部城市</option>
                {CITIES.map(c => <option key={c.code} value={c.code}>{c.nameZh} / {c.nameTh}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">车型</label>
              <select
                value={category} onChange={e => setCategory(e.target.value)}
                className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="">全部车型</option>
                <option value="motorcycle">摩托车</option>
                <option value="car">汽车</option>
              </select>
            </div>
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
          <Button onClick={search} className="mt-6 w-full" size="lg">搜索车辆</Button>
        </div>
      </div>
    </main>
  );
}
