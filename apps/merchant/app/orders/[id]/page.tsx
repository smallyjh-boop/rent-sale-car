'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface OrderDetail {
  id: string; order_number: string; status: string; payment_status: string;
  pickup_date: string; return_date: string; days_count: number;
  subtotal: number; total_amount: number; deposit_amount: number;
  online_amount: number; offline_amount: number; payment_mode: string;
  commission_amount: number; merchant_payout: number;
  offline_payment_confirmed: boolean;
  voucher_code: string | null;
  vehicles: { make: string; model: string; license_plate: string; category: string };
  users: { full_name: string; phone: string | null };
}

export default function MerchantOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [method, setMethod] = useState<'cash_merchant' | 'bank_transfer_merchant'>('cash_merchant');
  const [message, setMessage] = useState('');

  async function load() {
    const res = await fetch('/api/v1/merchant/orders', { credentials: 'include' });
    const j = await res.json();
    if (j.success) {
      const found = j.data.find((o: OrderDetail) => o.id === id);
      setOrder(found ?? null);
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, [id]);

  async function confirmOffline() {
    if (!order) return;
    setConfirming(true);
    try {
      const res = await fetch('/api/v1/orders/' + order.id + '/offline-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ method, amount: Number(order.offline_amount) }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '确认失败');
      setMessage('已确认收到线下付款 ' + formatTHB(Number(order.offline_amount)));
      load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '确认失败');
    }
    setConfirming(false);
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!order) return <div className="min-h-screen flex items-center justify-center text-slate-500">订单不存在</div>;

  const needsOfflineConfirm = Number(order.offline_amount) > 0 && !order.offline_payment_confirmed;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-3xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">订单详情</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/orders')}>返回</Button>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>{order.vehicles.make} {order.vehicles.model}</CardTitle>
              <Badge tone={order.status === 'completed' ? 'success' : 'info'}>{order.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">订单号</span><span className="font-mono">{order.order_number}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">凭证码</span><span className="font-mono font-bold text-brand-600">{order.voucher_code}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">车牌</span><span>{order.vehicles.license_plate}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">客户</span><span>{order.users.full_name} {order.users.phone ? '(' + order.users.phone + ')' : ''}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">租期</span><span>{order.pickup_date} → {order.return_date}（{order.days_count}天）</span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>收款明细</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">订单总额</span><span>{formatTHB(Number(order.total_amount))}</span></div>
            <div className="flex justify-between text-emerald-700">
              <span>线上已付（平台代收）</span><span>{formatTHB(Number(order.online_amount))}</span>
            </div>
            <div className="flex justify-between text-amber-700 font-medium">
              <span>线下应付（给车行）</span><span>{formatTHB(Number(order.offline_amount))}</span>
            </div>
            <div className="border-t pt-2 mt-2 space-y-1">
              <div className="flex justify-between text-slate-500"><span>平台佣金</span><span>-{formatTHB(Number(order.commission_amount))}</span></div>
              <div className="flex justify-between font-semibold"><span>你的实际收入</span><span className="text-emerald-600">{formatTHB(Number(order.merchant_payout))}</span></div>
            </div>
          </CardContent>
        </Card>

        {needsOfflineConfirm && (
          <Card className="border-amber-300">
            <CardHeader><CardTitle>确认收到线下付款</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-slate-600">
                客户取车时应付你 <span className="font-bold text-amber-700">{formatTHB(Number(order.offline_amount))}</span>
              </p>
              <div className="flex gap-2">
                <button className={`flex-1 p-2 rounded-lg border text-sm ${method === 'cash_merchant' ? 'border-brand-600 bg-brand-50 font-medium' : 'border-slate-300'}`}
                  onClick={() => setMethod('cash_merchant')}>现金</button>
                <button className={`flex-1 p-2 rounded-lg border text-sm ${method === 'bank_transfer_merchant' ? 'border-brand-600 bg-brand-50 font-medium' : 'border-slate-300'}`}
                  onClick={() => setMethod('bank_transfer_merchant')}>转账</button>
              </div>
              {message && <p className="text-sm text-slate-600">{message}</p>}
              <Button className="w-full" onClick={confirmOffline} loading={confirming}>
                确认已收到 {formatTHB(Number(order.offline_amount))}
              </Button>
            </CardContent>
          </Card>
        )}

        {!needsOfflineConfirm && Number(order.offline_amount) > 0 && (
          <Card className="border-emerald-300 bg-emerald-50">
            <CardContent className="p-4 text-center text-sm text-emerald-700">
              ✓ 线下收款已确认
            </CardContent>
          </Card>
        )}

        {['confirmed', 'picked_up', 'in_progress'].includes(order.status) && (
          <Button className="w-full" onClick={() => router.push('/orders/' + order.id + '/handover')}>
            去交接
          </Button>
        )}
      </div>
    </div>
  );
}
