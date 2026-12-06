'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card } from '@repo/ui';

interface Merchant {
  id: string; business_name: string; business_name_en: string | null;
  city: string; status: string; rating_avg: number; review_count: number;
  commission_rate: number; created_at: string;
  users: { email: string; phone: string | null };
}

export default function AdminMerchantsPage() {
  const router = useRouter();
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');

  async function load(status?: string) {
    setLoading(true);
    const url = '/api/v1/admin/merchants' + (status ? '?status=' + status : '');
    fetch(url, { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setMerchants(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }

  useEffect(() => { load(filter); }, [filter]);

  async function update(id: string, status: string) {
    if (!confirm('确定将此商户状态改为 ' + status + '？')) return;
    await fetch('/api/v1/admin/merchants', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify({ id, status }),
    });
    load(filter);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">商户审核</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>看板</Button>
            <select value={filter} onChange={e => setFilter(e.target.value)}
              className="h-8 rounded border border-slate-300 text-sm px-2">
              <option value="">全部</option>
              <option value="pending">待审核</option>
              <option value="approved">已通过</option>
              <option value="suspended">已暂停</option>
              <option value="rejected">已拒绝</option>
            </select>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         merchants.length === 0 ? <div className="py-20 text-center text-slate-500">暂无商户</div> :
         merchants.map(m => (
           <Card key={m.id} className="p-4">
             <div className="flex justify-between items-start gap-4">
               <div>
                 <h3 className="font-semibold">{m.business_name} {m.business_name_en ? '(' + m.business_name_en + ')' : ''}</h3>
                 <p className="text-sm text-slate-600">城市 {m.city} ｜ {m.users?.email}</p>
                 <p className="text-sm text-slate-500">佣金率 {(m.commission_rate * 100).toFixed(1)}% ｜ ★ {m.rating_avg} ({m.review_count})</p>
                 <p className="text-xs text-slate-400 mt-1">入驻 {m.created_at.slice(0, 10)}</p>
               </div>
               <div className="text-right flex-shrink-0 space-y-2">
                 <Badge tone={m.status === 'approved' ? 'success' : m.status === 'pending' ? 'warning' : 'danger'}>{m.status}</Badge>
                 <div className="flex gap-2 justify-end">
                   {m.status !== 'approved' && <Button size="sm" onClick={() => update(m.id, 'approved')}>通过</Button>}
                   {m.status !== 'suspended' && <Button size="sm" variant="outline" onClick={() => update(m.id, 'suspended')}>暂停</Button>}
                   {m.status !== 'rejected' && <Button size="sm" variant="destructive" onClick={() => update(m.id, 'rejected')}>拒绝</Button>}
                 </div>
               </div>
             </div>
           </Card>
         ))}
      </div>
    </div>
  );
}
