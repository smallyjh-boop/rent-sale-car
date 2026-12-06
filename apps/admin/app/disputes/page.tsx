'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Card as _C } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Dispute {
  id: string; order_number: string; status: string;
  deposit_amount: number; total_amount: number;
  pickup_date: string; return_date: string;
  cancelled_reason: string | null; notes: string | null;
  vehicles: { make: string; model: string; license_plate: string };
  merchants: { business_name: string; business_name_en: string | null };
  users: { full_name: string; email: string };
  deposits: { amount: number; status: string; deduction_reason: string | null; pickup_photos: string[]; return_photos: string[] }[];
}

export default function DisputesPage() {
  const router = useRouter();
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Dispute | null>(null);
  const [resolution, setResolution] = useState<'refund_full' | 'refund_partial' | 'reject' | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    fetch('/api/v1/admin/disputes', { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setDisputes(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function resolve() {
    if (!selected || !resolution || !note) return;
    setSaving(true);
    await fetch('/api/v1/admin/disputes/' + selected.id + '/resolve', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        resolution,
        refundAmount: resolution === 'refund_partial' ? Number(refundAmount) : undefined,
        decisionNote: note,
      }),
    });
    setSaving(false);
    setSelected(null);
    setResolution(null);
    setNote('');
    setRefundAmount('');
    load();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">纠纷仲裁</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/dashboard')}>看板</Button>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6 space-y-4">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         disputes.length === 0 ? <div className="py-20 text-center text-slate-500">暂无争议订单</div> :
         disputes.map(d => (
           <Card key={d.id} className="p-4">
             <div className="flex justify-between items-start gap-4">
               <div className="flex-1">
                 <div className="flex items-center gap-2">
                   <h3 className="font-semibold">{d.vehicles.make} {d.vehicles.model}</h3>
                   <Badge tone="danger">争议中</Badge>
                 </div>
                 <p className="text-sm text-slate-600">车牌 {d.vehicles.license_plate} ｜ {d.merchants.business_name || d.merchants.business_name_en}</p>
                 <p className="text-sm text-slate-500">客户 {d.users.full_name} ({d.users.email})</p>
                 <p className="text-sm text-slate-500">{d.pickup_date} → {d.return_date}</p>
                 <p className="text-sm text-slate-500">押金 {formatTHB(d.deposit_amount)} ｜ 订单金额 {formatTHB(d.total_amount)}</p>
                 {d.cancelled_reason && <p className="text-sm text-red-600 mt-1">原因: {d.cancelled_reason}</p>}
                 {(d.deposits?.length ?? 0) > 0 && (d.deposits[0]?.return_photos?.length ?? 0) > 0 && (
                   <div className="flex gap-2 mt-2">
                     {(d.deposits[0]?.return_photos ?? []).slice(0, 4).map((p, i) => (
                       <img key={i} src={p} className="w-16 h-16 rounded object-cover border" alt="photo" />
                     ))}
                   </div>
                 )}
               </div>
               <Button size="sm" onClick={() => setSelected(d)}>仲裁</Button>
             </div>

             {selected?.id === d.id && (
               <div className="mt-4 pt-4 border-t space-y-3">
                 <div className="flex gap-3">
                   <button className={`flex-1 p-3 rounded-lg border text-center text-sm ${resolution === 'refund_full' ? 'border-red-600 bg-red-50 font-medium' : 'border-slate-300'}`}
                     onClick={() => setResolution('refund_full')}>全额退还押金</button>
                   <button className={`flex-1 p-3 rounded-lg border text-center text-sm ${resolution === 'refund_partial' ? 'border-amber-600 bg-amber-50 font-medium' : 'border-slate-300'}`}
                     onClick={() => setResolution('refund_partial')}>部分退还</button>
                   <button className={`flex-1 p-3 rounded-lg border text-center text-sm ${resolution === 'reject' ? 'border-emerald-600 bg-emerald-50 font-medium' : 'border-slate-300'}`}
                     onClick={() => setResolution('reject')}>驳回（商户胜）</button>
                 </div>
                 {resolution === 'refund_partial' && (
                   <div>
                     <label className="text-sm font-medium">退还金额</label>
                     <input type="number" value={refundAmount} onChange={e => setRefundAmount(e.target.value)}
                       max={d.deposit_amount}
                       className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
                     <p className="text-xs text-slate-500">最多 {formatTHB(d.deposit_amount)}</p>
                   </div>
                 )}
                 <div>
                   <label className="text-sm font-medium">仲裁说明</label>
                   <textarea value={note} onChange={e => setNote(e.target.value)}
                     rows={3}
                     className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                 </div>
                 <div className="flex gap-3">
                   <Button onClick={resolve} loading={saving} disabled={!resolution || !note}>确认仲裁</Button>
                   <Button variant="outline" onClick={() => { setSelected(null); setResolution(null); }}>取消</Button>
                 </div>
               </div>
             )}
           </Card>
         ))}
      </div>
    </div>
  );
}
