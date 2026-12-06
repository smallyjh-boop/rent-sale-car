'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface LedgerRow {
  id: string; commission_amount: number; commission_rate: number;
  status: string; channel: string | null; collected_at: string | null;
  merchants: { business_name: string; business_name_en: string | null; city: string };
}

interface Tier { id: string; min_monthly_orders: number; max_monthly_orders: number | null; commission_rate: number; label: string }

export default function AdminCommissionsPage() {
  const router = useRouter();
  const [data, setData] = useState<{
    summary: { total: number; pending: number; collected: number; byChannel: Record<string, number> };
    ledger: LedgerRow[];
    tiers: Tier[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/admin/commissions', { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setData(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const CHANNEL_LABEL: Record<string, string> = {
    online_deposit: '线上定金',
    monthly_bill: '月度账单',
    credit_balance: '预付额度',
    manual: '人工收取',
    unknown: '未知',
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!data) return <div className="min-h-screen flex items-center justify-center text-slate-500">加载失败</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">佣金管理</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>看板</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/settlements')}>结算</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-5"><p className="text-sm text-slate-500">佣金总额</p><p className="text-2xl font-bold">{formatTHB(data.summary.total)}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-sm text-slate-500">已收</p><p className="text-2xl font-bold text-emerald-600">{formatTHB(data.summary.collected)}</p></CardContent></Card>
          <Card><CardContent className="p-5"><p className="text-sm text-slate-500">待收</p><p className="text-2xl font-bold text-amber-600">{formatTHB(data.summary.pending)}</p></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle>按收取渠道</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(data.summary.byChannel).map(([ch, amt]) => (
                <div key={ch} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">{CHANNEL_LABEL[ch] ?? ch}</p>
                  <p className="font-semibold">{formatTHB(amt)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>阶梯佣金规则</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.tiers.map(t => (
                <div key={t.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                  <span>{t.label}</span>
                  <span className="text-slate-500">
                    {t.min_monthly_orders}{t.max_monthly_orders !== null ? '-' + t.max_monthly_orders : '+'} 单/月
                  </span>
                  <Badge tone="info">{(Number(t.commission_rate) * 100).toFixed(0)}%</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>佣金明细</CardTitle></CardHeader>
          <CardContent>
            {data.ledger.length === 0 ? <p className="text-sm text-slate-500 text-center py-4">暂无记录</p> :
             <div className="space-y-2">
               {data.ledger.slice(0, 50).map(r => (
                 <div key={r.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                   <div>
                     <p className="font-medium">{r.merchants.business_name || r.merchants.business_name_en}</p>
                     <p className="text-xs text-slate-500">{r.merchants.city} ｜ {CHANNEL_LABEL[r.channel ?? 'unknown']}</p>
                   </div>
                   <div className="text-right flex items-center gap-3">
                     <span className="font-semibold">{formatTHB(Number(r.commission_amount))}</span>
                     <Badge tone={r.status === 'collected' ? 'success' : r.status === 'overdue' ? 'danger' : 'warning'}>
                       {r.status === 'collected' ? '已收' : r.status === 'overdue' ? '逾期' : '待收'}
                     </Badge>
                   </div>
                 </div>
               ))}
             </div>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
