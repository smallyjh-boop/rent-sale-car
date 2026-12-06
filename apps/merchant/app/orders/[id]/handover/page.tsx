'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from '@repo/ui';

interface OrderDetail {
  id: string; order_number: string; status: string;
  pickup_date: string; return_date: string;
  voucher_code: string;
  vehicles: { make: string; model: string; license_plate: string; category: string };
  users: { full_name: string; phone: string | null };
}

export default function HandoverPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [type, setType] = useState<'pickup' | 'return'>('pickup');
  const [mileage, setMileage] = useState('');
  const [fuelLevel, setFuelLevel] = useState(80);
  const [damages, setDamages] = useState<string[]>([]);
  const [damageInput, setDamageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/v1/merchant/orders', { credentials: 'include' })
      .then(r => r.json())
      .then(j => {
        if (j.success) {
          const found = j.data.find((o: { id: string }) => o.id === id);
          if (found) {
            setOrder(found);
            setType(found.status === 'picked_up' || found.status === 'in_progress' ? 'return' : 'pickup');
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  async function submit() {
    if (!order) return;
    setSaving(true); setError('');
    try {
      const res = await fetch(`/api/v1/merchant/orders/${order.id}/handover`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          type,
          mileage: mileage ? Number(mileage) : undefined,
          fuelLevel,
          damages,
        }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '交接失败');
      setMessage('交接完成');
      setTimeout(() => router.push('/orders'), 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : '交接失败');
    }
    setSaving(false);
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  if (!order) return <div className="min-h-screen flex items-center justify-center text-slate-500">订单不存在</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-2xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">车辆交接</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/orders')}>返回</Button>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>{order.vehicles.make} {order.vehicles.model}</CardTitle>
              <Badge tone="info">{order.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-600">车牌</span><span className="font-mono">{order.vehicles.license_plate}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">客户</span><span>{order.users.full_name} {order.users.phone}</span></div>
            <div className="flex justify-between"><span className="text-slate-600">凭证码</span><span className="font-mono font-bold">{order.voucher_code}</span></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>交接操作</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <button className={`flex-1 p-3 rounded-lg border text-center ${type === 'pickup' ? 'border-brand-600 bg-brand-50 font-medium' : 'border-slate-300'}`}
                onClick={() => setType('pickup')}>取车</button>
              <button className={`flex-1 p-3 rounded-lg border text-center ${type === 'return' ? 'border-brand-600 bg-brand-50 font-medium' : 'border-slate-300'}`}
                onClick={() => setType('return')}>还车</button>
            </div>

            <div>
              <label className="text-sm font-medium">里程数 (km)</label>
              <input type="number" value={mileage} onChange={e => setMileage(e.target.value)}
                placeholder="当前里程"
                className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
            </div>

            <div>
              <label className="text-sm font-medium">油量: {fuelLevel}%</label>
              <input type="range" min="0" max="100" value={fuelLevel} onChange={e => setFuelLevel(Number(e.target.value))}
                className="mt-1 w-full" />
            </div>

            <div>
              <label className="text-sm font-medium">损伤记录</label>
              <div className="flex gap-2 mt-1">
                <input value={damageInput} onChange={e => setDamageInput(e.target.value)}
                  placeholder="描述损伤（按 Enter 添加）"
                  className="flex-1 h-10 rounded-lg border border-slate-300 px-3 text-sm"
                  onKeyDown={e => { if (e.key === 'Enter' && damageInput) { setDamages([...damages, damageInput]); setDamageInput(''); } }} />
              </div>
              {damages.length > 0 && (
                <div className="flex gap-1 flex-wrap mt-2">
                  {damages.map((d, i) => (
                    <Badge key={i} tone="warning">{d} <button className="ml-1" onClick={() => setDamages(damages.filter((_, j) => j !== i))}>×</button></Badge>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            {message && <p className="text-sm text-emerald-600">{message}</p>}
            <Button className="w-full" size="lg" onClick={submit} loading={saving}>
              确认{type === 'pickup' ? '取车' : '还车'}完成
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
