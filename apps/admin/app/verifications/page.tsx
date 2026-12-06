'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Verif {
  id: string; order_id: string; amount: number; slip_url: string;
  status: string; created_at: string;
  orders: {
    order_number: string; total_amount: number; online_amount: number; status: string;
    users: { full_name: string; email: string };
  };
}

export default function VerificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<Verif[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [note, setNote] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);

  async function load(status: string) {
    setLoading(true);
    fetch('/api/v1/admin/verifications?status=' + status, { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setItems(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }

  useEffect(() => { load(filter); }, [filter]);

  async function review(id: string, decision: 'approve' | 'reject') {
    if (decision === 'reject' && !note) {
      alert('拒绝时必须填写原因');
      return;
    }
    await fetch('/api/v1/admin/verifications/' + id + '/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ decision, note: note || undefined }),
    });
    setActiveId(null);
    setNote('');
    load(filter);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">转账凭证核验</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>看板</Button>
            <select value={filter} onChange={e => setFilter(e.target.value)}
              className="h-8 rounded border border-slate-300 text-sm px-2">
              <option value="pending">待审核</option>
              <option value="verified">已通过</option>
              <option value="rejected">已拒绝</option>
            </select>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         items.length === 0 ? <div className="py-20 text-center text-slate-500">
           {filter === 'pending' ? '暂无待审核凭证' : '暂无记录'}
         </div> :
         items.map(v => (
           <Card key={v.id} className="p-4">
             <div className="flex gap-4">
               {/* 凭证图片 */}
               <div className="w-40 h-40 rounded-lg bg-slate-100 flex-shrink-0 overflow-hidden">
                 {v.slip_url ? (
                   <img src={v.slip_url} alt="转账凭证" className="w-full h-full object-contain" />
                 ) : <div className="w-full h-full flex items-center justify-center text-slate-400">无图片</div>}
               </div>

               <div className="flex-1">
                 <div className="flex justify-between items-start">
                   <div>
                     <h3 className="font-semibold font-mono text-sm">{v.orders?.order_number}</h3>
                     <p className="text-sm text-slate-600">用户 {v.orders?.users?.full_name} ({v.orders?.users?.email})</p>
                     <p className="text-sm text-slate-500">订单金额 {formatTHB(Number(v.orders?.total_amount ?? 0))}</p>
                     <p className="text-sm font-medium mt-1">
                       应转金额 <span className="text-brand-600">{formatTHB(Number(v.amount))}</span>
                     </p>
                     <p className="text-xs text-slate-400 mt-1">提交 {v.created_at.slice(0, 16).replace('T', ' ')}</p>
                   </div>
                   <Badge tone={v.status === 'pending' ? 'warning' : v.status === 'verified' ? 'success' : 'danger'}>
                     {v.status === 'pending' ? '待审核' : v.status === 'verified' ? '已通过' : '已拒绝'}
                   </Badge>
                 </div>

                 {v.status === 'pending' && (
                   <div className="mt-3 space-y-2">
                     {activeId === v.id && (
                       <input value={note} onChange={e => setNote(e.target.value)}
                         placeholder="审核备注（拒绝时必填）"
                         className="w-full h-9 rounded-lg border border-slate-300 px-3 text-sm" />
                     )}
                     <div className="flex gap-2">
                       <Button size="sm" onClick={() => {
                         if (activeId !== v.id) { setActiveId(v.id); setNote(''); return; }
                         review(v.id, 'approve');
                       }}>
                         {activeId === v.id ? '确认通过' : '通过'}
                       </Button>
                       <Button size="sm" variant="destructive" onClick={() => {
                         if (activeId !== v.id) { setActiveId(v.id); setNote(''); return; }
                         review(v.id, 'reject');
                       }}>
                         {activeId === v.id ? '确认拒绝' : '拒绝'}
                       </Button>
                       {activeId === v.id && (
                         <Button size="sm" variant="outline" onClick={() => { setActiveId(null); setNote(''); }}>取消</Button>
                       )}
                     </div>
                   </div>
                 )}
               </div>
             </div>
           </Card>
         ))}
      </div>
    </div>
  );
}
