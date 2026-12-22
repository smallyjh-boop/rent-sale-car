'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@repo/ui';
import { formatTHB } from '@repo/shared';
import type { Vehicle } from '@repo/database';

export default function MerchantVehiclesPage() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/merchant/vehicles', { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setVehicles(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">车队管理</h1>
          <div className="flex gap-2">
            <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => router.push('/availability')}>库存日历</Button><Button variant="outline" size="sm" onClick={() => router.push('/settlements')}>结算</Button><Button variant="outline" size="sm" onClick={() => router.push('/commissions')}>佣金</Button><Button variant="outline" size="sm" onClick={() => router.push('/credits')}>额度</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/reviews')}>评价</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/')}>首页</Button></div>
            <Button size="sm" onClick={() => router.push('/vehicles/new')}>+ 添加车辆</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         vehicles.length === 0 ? <div className="py-20 text-center text-slate-500">暂无车辆，点击右上角添加</div> :
         <div className="grid gap-4">
           {vehicles.map(v => (
             <Card key={v.id} className="p-4">
               <div className="flex gap-4 items-center">
                 <div className="w-20 h-16 rounded bg-slate-100 flex items-center justify-center text-3xl flex-shrink-0">
                   {v.category === 'motorcycle' ? '🏍️' : '🚗'}
                 </div>
                 <div className="flex-1">
                   <h3 className="font-semibold">{v.make} {v.model} <span className="text-sm text-slate-500">({v.year})</span></h3>
                   <p className="text-sm text-slate-600">车牌 {v.license_plate}</p>
                   <div className="flex gap-2 mt-1">
                     <Badge tone={v.status === 'active' ? 'success' : v.status === 'maintenance' ? 'warning' : 'neutral'}>{v.status}</Badge>
                     <Badge tone="neutral">{v.category}</Badge>
                   </div>
                 </div>
                 <div className="text-right">
                   <p className="text-xl font-bold text-brand-600">{formatTHB(v.daily_rate)}</p>
                   <p className="text-xs text-slate-500">/ 天 ｜ 押金 {formatTHB(v.deposit_amount)}</p>
                 </div>
               </div>
             </Card>
           ))}
         </div>}
      </div>
    </div>
  );
}
