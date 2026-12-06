'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Settlement {
  id: string; merchant_id: string;
  period_start: string; period_end: string;
  order_count: number; gross_amount: number;
  commission_amount: number; net_amount: number;
  status: string; paid_at: string | null;
  merchants: { business_name: string; business_name_en: string | null; city: string };
}

export default function AdminSettlementsPage() {
  const router = useRouter();
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [generating, setGenerating] = useState(false);

  async function load(status?: string) {
    setLoading(true);
    const url = '/api/v1/admin/settlements' + (status ? '?status=' + status : '');
    fetch(url, { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setSettlements(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }

  useEffect(() => { load(filter); }, [filter]);

  async function pay(id: string) {
    if (!confirm('确认标记为已打款？')) return;
    await fetch('/api/v1/admin/settlements/' + id + '/pay', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify({}),
    });
    load(filter);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">结算管理</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>看板</Button>
            <select value={filter} onChange={e => setFilter(e.target.value)}
              className="h-8 rounded border border-slate-300 text-sm px-2">
              <option value="">全部</option>
              <option value="pending">待打款</option>
              <option value="paid">已打款</option>
              <option value="failed">失败</option>
            </select>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         settlements.length === 0 ? <div className="py-20 text-center text-slate-500">暂无结算单</div> :
         settlements.map(s => (
           <Card key={s.id} className="p-4">
             <div className="flex justify-between items-start gap-4">
               <div>
                 <h3 className="font-semibold">{s.merchants.business_name || s.merchants.business_name_en}</h3>
                 <p className="text-sm text-slate-600">城市 {s.merchants.city}</p>
                 <p className="text-sm text-slate-500">周期 {s.period_start} ~ {s.period_end}</p>
                 <p className="text-sm text-slate-500">{s.order_count} 单 ｜ 毛额 {formatTHB(s.gross_amount)} ｜ 佣金 -{formatTHB(s.commission_amount)}</p>
                 {s.paid_at && <p className="text-xs text-slate-400">打款时间 {s.paid_at.slice(0, 10)}</p>}
               </div>
               <div className="text-right flex-shrink-0 space-y-2">
                 <Badge tone={s.status === 'paid' ? 'success' : s.status === 'failed' ? 'danger' : 'warning'}>{s.status}</Badge>
                 <p className="text-xl font-bold">{formatTHB(s.net_amount)}</p>
                 {s.status === 'pending' && (
                   <Button size="sm" onClick={() => pay(s.id)}>标记已打款</Button>
                 )}
               </div>
             </div>
           </Card>
         ))}
      </div>
    </div>
  );
}
