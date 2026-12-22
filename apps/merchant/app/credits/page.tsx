'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  deposit_add: '保证金', deposit_refund: '保证金退还', adjustment: '调整',
};

export default function MerchantCreditsPage() {
  const router = useRouter();
  const [credits, setCredits] = useState<Credits | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/merchant/credits', { credentials: 'include' })
      .then(r => r.json())
      .then(j => {
        if (j.success) { setCredits(j.data.credits); setTxs(j.data.transactions); }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!credits) return <div className="min-h-screen flex items-center justify-center text-slate-500">加载失败</div>;

  const isLow = credits.credit_balance < credits.low_balance_threshold;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">预付佣金额度</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/commissions')}>佣金台账</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/reviews')}>评价</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/vehicles')}>车队</Button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-4">
        {credits.auto_suspended && (
          <Card className="border-red-300 bg-red-50">
            <CardContent className="p-4">
              <p className="font-semibold text-red-700">⚠️ 已自动暂停接单</p>
              <p className="text-sm text-red-600 mt-1">预付佣金余额不足，请充值后恢复接单</p>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card><CardContent className="p-5">
            <p className="text-sm text-slate-500">可用余额</p>
            <p className={`text-3xl font-bold ${isLow ? 'text-red-600' : 'text-emerald-600'}`}>
              {formatTHB(credits.credit_balance)}
            </p>
            <p className="text-xs text-slate-400 mt-1">警戒线 {formatTHB(credits.low_balance_threshold)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-5">
            <p className="text-sm text-slate-500">履约保证金</p>
            <p className="text-3xl font-bold">{formatTHB(credits.deposit_held)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-5">
            <p className="text-sm text-slate-500">累计充值</p>
            <p className="text-3xl font-bold">{formatTHB(credits.total_topped_up)}</p>
          </CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle>如何充值</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>1. 转账到平台账户（联系客服获取账户信息）</p>
            <p>2. 发送转账凭证给平台客服</p>
            <p>3. 平台确认后 1 小时内到账</p>
            <p className="text-xs text-slate-500 pt-2">
              充值送额度：单次充 20,000 泰铢送 2,000（10%）
            </p>
            <div className="pt-2">
              <Button variant="outline" size="sm">联系客服充值</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>额度流水</CardTitle></CardHeader>
          <CardContent>
            {txs.length === 0 ? <p className="text-sm text-slate-500 text-center py-4">暂无记录</p> :
             <div className="space-y-2">
               {txs.map(t => (
                 <div key={t.id} className="flex justify-between items-center py-2 border-b last:border-0 text-sm">
                   <div>
                     <p className="font-medium">{TYPE_LABEL[t.type] ?? t.type}</p>
                     <p className="text-xs text-slate-500">{t.created_at.slice(0, 16).replace('T', ' ')}
                       {t.notes ? ' · ' + t.notes : ''}</p>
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
