'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface MOrder {
  id: string; order_number: string; status: string; payment_status: string;
  pickup_date: string; return_date: string; days_count: number;
  total_amount: number; commission_amount: number; merchant_payout: number;
  vehicles: { make: string; model: string; license_plate: string };
  users: { full_name: string; phone: string | null };
}

const STATUS_TONE: Record<string, 'neutral'|'success'|'warning'|'danger'|'info'> = {
  pending_payment: 'warning', confirmed: 'info', picked_up: 'info',
  in_progress: 'info', returned: 'neutral', completed: 'success',
  cancelled: 'danger', disputed: 'danger', refunded: 'neutral',
};

export default function MerchantOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<MOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/merchant/orders', { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setOrders(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">订单管理</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/vehicles')}>车队</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/reviews')}>评价</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/')}>首页</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         orders.length === 0 ? <div className="py-20 text-center text-slate-500">暂无订单</div> :
         orders.map(o => (
           <Card key={o.id} className="p-4">
             <div className="flex justify-between items-start gap-4">
               <div>
                 <h3 className="font-semibold">{o.vehicles.make} {o.vehicles.model}</h3>
                 <p className="text-sm text-slate-600">车牌 {o.vehicles.license_plate}</p>
                 <p className="text-sm text-slate-500 mt-1">客户 {o.users.full_name} {o.users.phone ? '(' + o.users.phone + ')' : ''}</p>
                 <p className="text-sm text-slate-500">{o.pickup_date} → {o.return_date}（{o.days_count}天）</p>
                 <p className="text-xs text-slate-400 mt-1">订单号 {o.order_number}</p>
               </div>
               <div className="text-right flex-shrink-0">
                 <Badge tone={STATUS_TONE[o.status] ?? 'neutral'}>{o.status}</Badge>
                 <p className="text-lg font-bold mt-2">{formatTHB(o.total_amount)}</p>
                 <p className="text-xs text-slate-500">佣金 -{formatTHB(o.commission_amount)}</p>
                 <p className="text-sm text-emerald-600 font-medium">结算 {formatTHB(o.merchant_payout)}</p>
                 {['confirmed','picked_up','in_progress'].includes(o.status) && (
                   <Button size="sm" className="mt-2" onClick={() => router.push('/orders/' + o.id + '/handover')}>去交接</Button>
                 )}
               </div>
             </div>
           </Card>
         ))}
      </div>
    </div>
  );
}
