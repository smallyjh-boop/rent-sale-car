'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Bill {
  id: string; merchant_id: string; bill_month: string;
  order_count: number; total_commission: number;
  status: string; due_date: string; paid_amount: number;
  merchants: { business_name: string; business_name_en: string | null; city: string };
}

export default function AdminBillsPage() {
  const router = useRouter();
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState('');

  async function load() {
    setLoading(true);
    const res = await fetch('/api/v1/admin/commissions', { credentials: 'include' });
    const j = await res.json();
    if (j.success) setBills(j.data.bills ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function generate() {
    setGenerating(true); setMessage('');
    try {
      const res = await fetch('/api/v1/admin/bills/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({}),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '生成失败');
      setMessage(`已生成 ${j.data.generated} 张账单（${j.data.billMonth}）`);
      load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '生成失败');
    }
    setGenerating(false);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">商户账单</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/commissions')}>佣金</Button>
            <Button size="sm" onClick={generate} loading={generating}>生成上月账单</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {message && <p className="text-sm text-slate-700 bg-white rounded-lg p-3 border">{message}</p>}
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         bills.length === 0 ? <div className="py-20 text-center text-slate-500">暂无账单，点击右上角生成</div> :
         bills.map(b => (
           <Card key={b.id} className="p-4">
             <div className="flex justify-between items-center">
               <div>
                 <h3 className="font-semibold">{b.merchants.business_name || b.merchants.business_name_en}</h3>
                 <p className="text-sm text-slate-600">{b.merchants.city} ｜ {b.bill_month}</p>
                 <p className="text-sm text-slate-500">{b.order_count} 单 ｜ 到期 {b.due_date}</p>
               </div>
               <div className="text-right">
                 <Badge tone={b.status === 'paid' ? 'success' : b.status === 'overdue' ? 'danger' : 'warning'}>
                   {b.status === 'paid' ? '已缴' : b.status === 'overdue' ? '逾期' : b.status === 'partial' ? '部分缴' : '待缴'}
                 </Badge>
                 <p className="text-xl font-bold mt-1">{formatTHB(Number(b.total_commission))}</p>
                 {Number(b.paid_amount) > 0 && (
                   <p className="text-xs text-emerald-600">已缴 {formatTHB(Number(b.paid_amount))}</p>
                 )}
               </div>
             </div>
           </Card>
         ))}
      </div>
    </div>
  );
}
