'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Settlement {
  id: string; period_start: string; period_end: string;
  order_count: number; gross_amount: number; commission_amount: number;
  net_amount: number; status: string; paid_at: string | null;
}

interface PendingOrder {
  id: string; order_number: string; total_amount: number;
  commission_amount: number; merchant_payout: number;
  pickup_date: string; return_date: string;
}

export default function SettlementsPage() {
  const router = useRouter();
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [pending, setPending] = useState<PendingOrder[]>([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/merchant/settlements', { credentials: 'include' })
      .then(r => r.json())
      .then(j => {
        if (j.success) {
          setSettlements(j.data.settlements);
          setPending(j.data.pending_orders);
          setBalance(j.data.balance_due);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">结算记录</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/orders')}>订单</Button>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        <Card className="p-5">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-slate-500">待结算余额</p>
              <p className="text-3xl font-bold text-emerald-600">{formatTHB(balance)}</p>
            </div>
            <div className="text-right text-sm text-slate-500">
              <p>待结算订单: {pending.length} 单</p>
              <p>结算周期: 每周 T+7</p>
            </div>
          </div>
        </Card>

        <div>
          <h2 className="text-lg font-semibold mb-3">待结算订单</h2>
          {pending.length === 0 ? (
            <p className="text-slate-500 text-sm">暂无待结算订单</p>
          ) : (
            <div className="space-y-3">
              {pending.map(o => (
                <Card key={o.id} className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">订单 {o.order_number}</p>
                      <p className="text-sm text-slate-500">{o.pickup_date} → {o.return_date}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{formatTHB(o.merchant_payout)}</p>
                      <p className="text-xs text-slate-500">佣金 -{formatTHB(o.commission_amount)}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">结算历史</h2>
          {settlements.length === 0 ? (
            <p className="text-slate-500 text-sm">暂无结算记录</p>
          ) : (
            <div className="space-y-3">
              {settlements.map(s => (
                <Card key={s.id} className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{s.period_start} ~ {s.period_end}</p>
                      <p className="text-sm text-slate-500">{s.order_count} 单 ｜ 毛额 {formatTHB(s.gross_amount)} ｜ 佣金 -{formatTHB(s.commission_amount)}</p>
                      {s.paid_at && <p className="text-xs text-slate-400">打款时间 {s.paid_at.slice(0, 10)}</p>}
                    </div>
                    <div className="text-right">
                      <Badge tone={s.status === 'paid' ? 'success' : 'warning'}>{s.status}</Badge>
                      <p className="text-lg font-bold mt-1">{formatTHB(s.net_amount)}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
