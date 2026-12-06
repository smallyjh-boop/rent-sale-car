'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { useAuth } from '@/lib/auth/use-auth';
import { Badge, Button } from '@repo/ui';
import { formatTHB } from '@repo/shared';
import { SiteHeader } from '@/components/site-header';

interface Order {
  id: string; order_number: string; status: string;
  pickup_date: string; return_date: string; days_count: number;
  total_amount: number; deposit_amount: number;
  vehicles: { make: string; model: string; year: number; images: string[]; category: string };
  merchants: { business_name: string; business_name_en: string | null };
}

const STATUS_TONE: Record<string, 'neutral'|'success'|'warning'|'danger'|'info'> = {
  pending_payment: 'warning', confirmed: 'info', picked_up: 'info',
  in_progress: 'info', returned: 'neutral', completed: 'success',
  cancelled: 'danger', disputed: 'danger', refunded: 'neutral',
};

export default function OrdersPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    apiFetch<Order[]>('/orders').then(setOrders).catch(console.error);
  }, [user]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-4">
        {orders.length === 0 ? (
          <div className="py-20 text-center text-slate-500">暂无订单</div>
        ) : orders.map(o => (
          <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold">{o.vehicles.make} {o.vehicles.model}</h3>
                <p className="text-sm text-slate-600">{o.merchants.business_name || o.merchants.business_name_en}</p>
                <p className="text-sm text-slate-500 mt-1">
                  {o.pickup_date} → {o.return_date}（{o.days_count}天）
                </p>
                <p className="text-xs text-slate-400 mt-1">订单号 {o.order_number}</p>
              </div>
              <div className="text-right">
                <Badge tone={STATUS_TONE[o.status] ?? 'neutral'}>{o.status}</Badge>
                <p className="text-lg font-bold mt-2">{formatTHB(o.total_amount)}</p>
                <Button size="sm" variant="outline" className="mt-2"
                  onClick={() => router.push(`/orders/${o.id}`)}>详情</Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
