'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Credits {
  credit_balance: number; deposit_held: number;
  total_topped_up: number; low_balance_threshold: number;
  auto_suspended: boolean;
}

interface Tx {
  id: string; type: string; amount: number;
  balance_after: number; notes: string | null; created_at: string;
}

const TYPE_LABEL: Record<string, string> = {
  topup: '充值', commission_deduct: '佣金扣减',
  deposit_add: '保证金', deposit_refund: '保证金退还', adjustment: '人工调整',
};

export default function AdminMerchantCreditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [credits, setCredits] = useState<Credits | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [type, setType] = useState<'topup' | 'deposit_add' | 'adjustment'>('topup');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function load() {
    const res = await fetch('/api/v1/admin/merchants/' + id + '/credit', { credentials: 'include' });
    const j = await res.json();
    if (j.success) { setCredits(j.data.credits); setTxs(j.data.transactions); }
  }

  useEffect(() => { load(); }, [id]);

  async function submit() {
    if (!amount) return;
    setSaving(true); setMessage('');
    try {
      const res = await fetch('/api/v1/admin/merchants/' + id + '/credit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ type, amount: Number(amount), notes: notes || undefined }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '操作失败');
      setMessage('操作成功，当前余额 ' + formatTHB(Number(j.data.credit_balance)));
      setAmount(''); setNotes('');
      load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '操作失败');
    }
    setSaving(false);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">商户信用账户</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/merchants')}>返回</Button>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-4">
        {credits && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card><CardContent className="p-5">
              <p className="text-sm text-slate-500">预付佣金余额</p>
              <p className={`text-2xl font-bold ${credits.auto_suspended ? 'text-red-600' : ''}`}>
                {formatTHB(credits.credit_balance)}
              </p>
              {credits.auto_suspended && <Badge tone="danger">已自动停单</Badge>}
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <p className="text-sm text-slate-500">履约保证金</p>
              <p className="text-2xl font-bold">{formatTHB(credits.deposit_held)}</p>
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <p className="text-sm text-slate-500">累计充值</p>
              <p className="text-2xl font-bold">{formatTHB(credits.total_topped_up)}</p>
              <p className="text-xs text-slate-400 mt-1">警戒线 {formatTHB(credits.low_balance_threshold)}</p>
            </CardContent></Card>
          </div>
        )}

        <Card>
          <CardHeader><CardTitle>额度操作</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              {[
                { k: 'topup', label: '充值额度' },
                { k: 'deposit_add', label: '增加保证金' },
                { k: 'adjustment', label: '人工调整' },
              ].map(o => (
                <button key={o.k} type="button" onClick={() => setType(o.k as typeof type)}
                  className={`flex-1 p-2 rounded-lg border text-sm ${type === o.k ? 'border-brand-600 bg-brand-50 font-medium' : 'border-slate-300'}`}>
                  {o.label}
                </button>
              ))}
            </div>
            <div>
              <label className="text-sm font-medium">金额（泰铢）</label>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
                className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
              <p className="text-xs text-slate-500 mt-1">调整可为负数</p>
            </div>
            <div>
              <label className="text-sm font-medium">备注</label>
              <input value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="如：季度充值优惠"
                className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>
            {message && <p className="text-sm text-slate-700">{message}</p>}
            <Button onClick={submit} loading={saving} disabled={!amount}>执行</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>流水记录</CardTitle></CardHeader>
          <CardContent>
            {txs.length === 0 ? <p className="text-sm text-slate-500 text-center py-4">暂无记录</p> :
             <div className="space-y-2">
               {txs.map(t => (
                 <div key={t.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                   <div>
                     <p className="font-medium">{TYPE_LABEL[t.type] ?? t.type}</p>
                     <p className="text-xs text-slate-500">
                       {t.created_at.slice(0, 16).replace('T', ' ')}
                       {t.notes ? ' · ' + t.notes : ''}
                     </p>
                   </div>
                   <div className="text-right">
                     <p className={Number(t.amount) >= 0 ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                       {Number(t.amount) >= 0 ? '+' : ''}{formatTHB(Number(t.amount))}
                     </p>
                     <p className="text-xs text-slate-400">余额 {formatTHB(Number(t.balance_after))}</p>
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
