'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { useAuth } from '@/lib/auth/use-auth';
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from '@repo/ui';
import { formatTHB, PAYMENT_METHODS, getPaymentMethodsByScope } from '@repo/shared';
import type { PaymentMethodType } from '@repo/shared';

interface OrderDetail {
  id: string; order_number: string; status: string;
  pickup_date: string; return_date: string; days_count: number;
  subtotal: number; total_amount: number; deposit_amount: number;
  online_amount: number; offline_amount: number; payment_mode: string;
  commission_amount: number;
  vehicles: { make: string; model: string; year: number; license_plate: string };
  merchants: { business_name: string; business_name_en: string | null };
}

const METHOD_ICONS: Record<string, string> = {
  credit_card: '💳',
  promptpay: '📱',
  bank_transfer_platform: '🏦',
};

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [method, setMethod] = useState<PaymentMethodType>('promptpay');
  const [slipUrl, setSlipUrl] = useState('');
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<{ message: string; onlinePaid?: number; offlineToPay?: number; status?: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    apiFetch<OrderDetail>('/orders/' + id).then(setOrder).catch(e => setError(e.message));
  }, [id, user]);

  async function pay() {
    if (method === 'bank_transfer_platform' && !slipUrl) {
      setError('请填写转账凭证图片地址');
      return;
    }
    setPaying(true); setError('');
    try {
      const res = await apiFetch<{ message: string; onlinePaid?: number; offlineToPay?: number; status?: string }>('/payments', {
        method: 'POST',
        body: JSON.stringify({ orderId: id, method, slipUrl: slipUrl || undefined }),
      });
      setResult(res);
      if (res.status !== 'awaiting_verification') {
        setTimeout(() => router.push('/orders/' + id), 2500);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '支付失败');
    }
    setPaying(false);
  }

  if (!order) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;

  const onlineAmount = Number(order.online_amount) || Number(order.total_amount);
  const offlineAmount = Number(order.offline_amount) || 0;
  const onlineMethods = getPaymentMethodsByScope('online');
  const offlineMethods = getPaymentMethodsByScope('offline');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-2xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">订单支付</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/orders')}>订单列表</Button>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
        <Card>
          <CardHeader><CardTitle>{order.vehicles.make} {order.vehicles.model}</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">租车行</span><span>{order.merchants.business_name || order.merchants.business_name_en}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">租期</span><span>{order.pickup_date} → {order.return_date}（{order.days_count}天）</span></div>
            <div className="flex justify-between"><span className="text-slate-600">订单号</span><span className="font-mono">{order.order_number}</span></div>
          </CardContent>
        </Card>

        {/* 拆单明细 */}
        <Card>
          <CardHeader><CardTitle>费用明细</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm"><span>租车费</span><span>{formatTHB(order.subtotal)}</span></div>
            <div className="flex justify-between text-sm text-slate-600"><span>押金（还车退还）</span><span>{formatTHB(order.deposit_amount)}</span></div>

            {offlineAmount > 0 ? (
              <>
                <div className="border-t pt-2 mt-2 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">① 现在线上支付</span>
                    <span className="text-lg font-bold text-brand-600">{formatTHB(onlineAmount)}</span>
                  </div>
                  <p className="text-xs text-slate-500">包含押金和平台服务费，由平台收取托管</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-amber-800">② 取车时付给车行</span>
                    <span className="text-lg font-bold text-amber-700">{formatTHB(offlineAmount)}</span>
                  </div>
                  <p className="text-xs text-amber-600 mt-1">支持现金、转账或 PromptPay，直接付给车行</p>
                </div>
              </>
            ) : (
              <div className="flex justify-between pt-2 border-t text-lg font-bold">
                <span>本次支付</span>
                <span className="text-brand-600">{formatTHB(onlineAmount)}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {result ? (
          <Card className={result.status === 'awaiting_verification' ? 'border-amber-300 bg-amber-50' : 'border-emerald-300 bg-emerald-50'}>
            <CardContent className="p-5 text-center">
              <p className="text-2xl mb-2">{result.status === 'awaiting_verification' ? '⏳' : '✓'}</p>
              <p className="font-semibold">{result.message}</p>
              {result.offlineToPay ? (
                <p className="text-sm text-slate-600 mt-2">
                  取车时还需向车行支付 {formatTHB(result.offlineToPay)}
                </p>
              ) : null}
              {result.status !== 'awaiting_verification' && (
                <p className="text-sm text-slate-600 mt-2">正在跳转订单详情...</p>
              )}
            </CardContent>
          </Card>
        ) : (
          <>
            {/* 线上支付方式选择 */}
            <Card>
              <CardHeader><CardTitle>选择线上支付方式</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {onlineMethods.map(m => (
                  <button key={m.code} type="button" onClick={() => setMethod(m.code)}
                    className={`w-full p-3 rounded-lg border text-left flex items-center justify-between ${method === m.code ? 'border-brand-600 bg-brand-50' : 'border-slate-300'}`}>
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{METHOD_ICONS[m.code] ?? '💰'}</span>
                      <div>
                        <p className="font-medium text-sm">{m.labelZh}</p>
                        <p className="text-xs text-slate-500">
                          {m.feeRate > 0 ? `手续费约 ${(m.feeRate * 100).toFixed(1)}%` : '无手续费'}
                          {m.code === 'bank_transfer_platform' && ' · 需上传凭证'}
                        </p>
                      </div>
                    </div>
                    {method === m.code && <Badge tone="info">已选</Badge>}
                  </button>
                ))}

                {method === 'bank_transfer_platform' && (
                  <div className="mt-3">
                    <label className="text-sm font-medium">转账凭证图片地址</label>
                    <input value={slipUrl} onChange={e => setSlipUrl(e.target.value)}
                      placeholder="https://... 或上传后的图片链接"
                      className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
                    <p className="text-xs text-slate-500 mt-1">提交后由平台人工核验，通常 1 小时内确认</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 线下支付方式说明 */}
            {offlineAmount > 0 && (
              <Card>
                <CardHeader><CardTitle>取车时线下支付方式</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                  {offlineMethods.map(m => (
                    <div key={m.code} className="flex items-center justify-between py-2 text-sm">
                      <span>{m.labelZh}</span>
                      <Badge tone="neutral">无手续费</Badge>
                    </div>
                  ))}
                  <p className="text-xs text-slate-500 pt-1">
                    线下余款直接付给车行，不经平台，无支付手续费
                  </p>
                </CardContent>
              </Card>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button className="w-full" size="lg" onClick={pay} loading={paying}>
              线上支付 {formatTHB(onlineAmount)}
            </Button>
            <p className="text-xs text-slate-500 text-center">
              支付即表示同意《租车条款》｜ 24小时前可免费取消
            </p>
          </>
        )}
      </div>
    </div>
  );
}
