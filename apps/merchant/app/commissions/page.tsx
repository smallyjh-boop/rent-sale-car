'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface LedgerRow {
  id: string; commission_rate: number; commission_amount: number;
  status: string; channel: string | null; collected_at: string | null;
  created_at: string;
  orders: { order_number: string; total_amount: number } | null;
}

interface Credits { credit_balance: number; deposit_held: number }
interface Bill {
  id: string; bill_month: string; order_count: number;
  total_commission: number; status: string; due_date: string; paid_amount: number;
}

const STATUS_TONE: Record<string, 'neutral'|'success'|'warning'|'danger'|'info'> = {
  collected: 'success', pending: 'warning', overdue: 'danger', waived: 'neutral',
};

export default function CommissionsPage() {
  const router = useRouter();
  const [data, setData] = useState<{
    commission_rate: number;
    summary: { total: number; pending: number; collected: number };
    ledger: LedgerRow[];
    credits: Credits;
    bills: Bill[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/merchant/commissions', { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setData(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-500">加载失败</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">佣金台账</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/settlements')}>结算</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/reviews')}>评价</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/vehicles')}>车队</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {/* 概览 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-5">
            <p className="text-sm text-slate-500">当前佣金率</p>
            <p className="text-3xl font-bold">{(data.commission_rate * 100).toFixed(1)}%</p>
          </CardContent></Card>
          <Card><CardContent className="p-5">
            <p className="text-sm text-slate-500">待缴佣金</p>
            <p className="text-3xl font-bold text-amber-600">{formatTHB(data.summary.pending)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-5">
            <p className="text-sm text-slate-500">已缴佣金</p>
            <p className="text-3xl font-bold text-emerald-600">{formatTHB(data.summary.collected)}</p>
          </CardContent></Card>
        </div>

        {/* 预付额度 */}
        <Card>
          <CardHeader><CardTitle>预付佣金额度</CardTitle></CardHeader>
          <CardContent>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-2xl font-bold">{formatTHB(data.credits.credit_balance)}</p>
                <p className="text-sm text-slate-500">
                  余额不足会自动暂停接单 ｜ 履约保证金 {formatTHB(data.credits.deposit_held)}
                </p>
              </div>
              <Button variant="outline" size="sm">充值</Button>
            </div>
          </CardContent>
        </Card>

        {/* 月度账单 */}
        {data.bills.length > 0 && (
          <Card>
            <CardHeader><CardTitle>月度账单</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {data.bills.map(b => (
                <div key={b.id} className="flex justify-between items-center py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium">{b.bill_month}</p>
                    <p className="text-xs text-slate-500">{b.order_count} 单 ｜ 到期 {b.due_date}</p>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <span className="font-semibold">{formatTHB(b.total_commission)}</span>
                    <Badge tone={b.status === 'paid' ? 'success' : b.status === 'overdue' ? 'danger' : 'warning'}>
                      {b.status === 'paid' ? '已缴' : b.status === 'overdue' ? '逾期' : '待缴'}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* 佣金明细 */}
        <Card>
          <CardHeader><CardTitle>佣金明细（最近 100 条）</CardTitle></CardHeader>
          <CardContent>
            {data.ledger.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">暂无记录</p>
            ) : (
              <div className="space-y-2">
                {data.ledger.map(r => (
                  <div key={r.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                    <div>
                      <p className="font-mono text-xs">{r.orders?.order_number ?? '-'}</p>
                      <p className="text-xs text-slate-500">
                        订单金额 {formatTHB(Number(r.orders?.total_amount ?? 0))} ｜ 佣金率 {(Number(r.commission_rate) * 100).toFixed(1)}%
                      </p>
                    </div>
                    <div className="text-right flex items-center gap-3">
                      <span className="font-semibold">{formatTHB(Number(r.commission_amount))}</span>
                      <Badge tone={STATUS_TONE[r.status] ?? 'neutral'}>
                        {r.status === 'collected' ? '已收' : r.status === 'overdue' ? '逾期' : r.status === 'waived' ? '减免' : '待收'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
