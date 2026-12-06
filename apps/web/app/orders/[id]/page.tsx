'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { useAuth } from '@/lib/auth/use-auth';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB } from '@repo/shared';
import { SiteHeader } from '@/components/site-header';

interface OrderDetail {
  id: string; order_number: string; status: string; payment_status: string;
  pickup_date: string; return_date: string; days_count: number;
  subtotal: number; total_amount: number; deposit_amount: number;
  voucher_code: string | null; pickup_location: string | null;
  vehicles: { make: string; model: string; year: number; images: string[]; category: string };
  merchants: { business_name: string; business_name_en: string | null; address: string | null; phone: string | null };
  deposits: { amount: number; status: string }[];
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    apiFetch<OrderDetail>(`/orders/${id}`).then(setOrder).catch(console.error);
  }, [id, user]);

  async function cancel() {
    if (!order) return;
    if (!confirm('确定取消此订单？')) return;
    setCancelling(true);
    try {
      await apiFetch(`/orders/${order.id}/cancel`, { method: 'POST', body: JSON.stringify({ reason: 'user_cancel' }) });
      setOrder({ ...order, status: 'cancelled' });
    } catch (e) { alert(e instanceof Error ? e.message : '取消失败'); }
    setCancelling(false);
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!order) return <div className="min-h-screen flex items-center justify-center text-slate-500">订单不存在</div>;

  const cancellable = ['pending_payment', 'confirmed'].includes(order.status);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>{order.vehicles.make} {order.vehicles.model}</CardTitle>
              <Badge tone={order.status === 'completed' ? 'success' : order.status === 'cancelled' ? 'danger' : 'info'}>{order.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">订单号</span><span className="font-mono">{order.order_number}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">取车凭证码</span><span className="font-mono font-bold">{order.voucher_code}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">租期</span><span>{order.pickup_date} → {order.return_date}（{order.days_count}天）</span></div>
            <div className="flex justify-between"><span className="text-slate-600">取车点</span><span>{order.pickup_location || order.merchants.address || '-'}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">租车行</span><span>{order.merchants.business_name || order.merchants.business_name_en}</span></div>
            {order.merchants.phone && <div className="flex justify-between"><span className="text-slate-600">联系电话</span><span>{order.merchants.phone}</span></div>}
            <div className="flex justify-between pt-2 border-t"><span className="font-medium">车费合计</span><span className="font-bold">{formatTHB(order.total_amount)}</span></div>
            <div className="flex justify-between text-slate-500"><span>押金（另收，还车退还）</span><span>{formatTHB(order.deposit_amount)}</span></div>
          </CardContent>
        </Card>

        {order.status === 'pending_payment' && (
          <Button className="w-full" size="lg" onClick={() => router.push('/checkout/' + order.id)}>
            立即支付 {formatTHB(order.total_amount)}
          </Button>
        )}

        {order.status === 'completed' && (
          <Button className="w-full" onClick={() => router.push('/orders/' + order.id + '/review')}>
            评价这次租车
          </Button>
        )}

        {cancellable && (
          <Button variant="destructive" className="w-full" onClick={cancel} loading={cancelling}>
            取消订单（24小时前免费）
          </Button>
        )}
      </div>
    </div>
  );
}
