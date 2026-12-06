'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent, Button } from '@repo/ui';
import { formatTHB } from '@repo/shared';

interface Stats {
  merchants: { total: number };
  vehicles: { total: number };
  users: { total: number };
  orders: { total: number; gmv: number; commission: number };
}

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/admin/stats', { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setStats(j.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">平台管理后台</h1>
          <div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => router.push('/merchants')}>商户审核</Button><Button variant="outline" size="sm" onClick={() => router.push('/settlements')}>结算管理</Button><Button variant="outline" size="sm" onClick={() => router.push('/disputes')}>纠纷仲裁</Button><Button variant="outline" size="sm" onClick={() => router.push('/verifications')}>凭证核验</Button><Button variant="outline" size="sm" onClick={() => router.push('/commissions')}>佣金</Button><Button variant="outline" size="sm" onClick={() => router.push('/bills')}>账单</Button></div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         !stats ? <div className="py-20 text-center text-slate-500">加载失败</div> :
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
           <Card><CardContent className="p-5"><p className="text-sm text-slate-500">总用户</p><p className="text-3xl font-bold">{stats.users.total}</p></CardContent></Card>
           <Card><CardContent className="p-5"><p className="text-sm text-slate-500">租车行</p><p className="text-3xl font-bold">{stats.merchants.total}</p></CardContent></Card>
           <Card><CardContent className="p-5"><p className="text-sm text-slate-500">车辆</p><p className="text-3xl font-bold">{stats.vehicles.total}</p></CardContent></Card>
           <Card><CardContent className="p-5"><p className="text-sm text-slate-500">订单</p><p className="text-3xl font-bold">{stats.orders.total}</p></CardContent></Card>
           <Card className="sm:col-span-2"><CardHeader><CardTitle>平台 GMV</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold text-brand-600">{formatTHB(stats.orders.gmv)}</p></CardContent></Card>
           <Card className="sm:col-span-2"><CardHeader><CardTitle>平台佣金收入</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold text-emerald-600">{formatTHB(stats.orders.commission)}</p></CardContent></Card>
         </div>}
      </div>
    </div>
  );
}
