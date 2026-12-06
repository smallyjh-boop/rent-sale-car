'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from '@repo/ui';
import type { Vehicle } from '@repo/database';

interface Day { date: string; is_available: boolean; locked_by_order: string | null }

export default function AvailabilityPage() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [days, setDays] = useState<Day[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selStart, setSelStart] = useState('');
  const [selEnd, setSelEnd] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/v1/merchant/vehicles', { credentials: 'include' })
      .then(r => r.json())
      .then(j => {
        if (j.success) { setVehicles(j.data); if (j.data.length) setSelected(j.data[0].id); }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) return;
    const from = new Date().toISOString().slice(0, 10);
    const to = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
    fetch(`/api/v1/merchant/availability?vehicleId=${selected}&from=${from}&to=${to}`, { credentials: 'include' })
      .then(r => r.json())
      .then(j => { if (j.success) setDays(j.data.days); })
      .catch(() => {});
  }, [selected]);

  async function toggleRange(isAvailable: boolean) {
    if (!selected || !selStart || !selEnd) { setMessage('请选择起止日期'); return; }
    setSaving(true); setMessage('');
    const res = await fetch('/api/v1/merchant/availability', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ vehicleId: selected, startDate: selStart, endDate: selEnd, isAvailable }),
    });
    const j = await res.json();
    setMessage(j.success ? `已更新 ${j.data.updated} 天` : (j.error?.message ?? '失败'));
    setSaving(false);
    // reload
    const from = new Date().toISOString().slice(0, 10);
    const to = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
    fetch(`/api/v1/merchant/availability?vehicleId=${selected}&from=${from}&to=${to}`, { credentials: 'include' })
      .then(r => r.json())
      .then(j2 => { if (j2.success) setDays(j2.data.days); });
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">库存日历</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/vehicles')}>车队</Button>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        <Card>
          <CardHeader><CardTitle>选择车辆</CardTitle></CardHeader>
          <CardContent>
            <select value={selected} onChange={e => setSelected(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm">
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>{v.make} {v.model} ({v.license_plate})</option>
              ))}
            </select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>批量设置可用性</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">开始日期</label>
                <input type="date" value={selStart} onChange={e => setSelStart(e.target.value)}
                  className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium">结束日期</label>
                <input type="date" value={selEnd} onChange={e => setSelEnd(e.target.value)}
                  className="mt-1 w-full h-10 rounded-lg border border-slate-300 px-3 text-sm" />
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => toggleRange(true)} loading={saving}>设为可用</Button>
              <Button variant="outline" onClick={() => toggleRange(false)} loading={saving}>设为不可用（维修/留用）</Button>
            </div>
            {message && <p className="text-sm text-slate-600">{message}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>未来 60 天可用性</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1">
              {days.map(d => (
                <div key={d.date}
                  className={`p-2 text-center text-xs rounded border ${
                    d.locked_by_order ? 'bg-blue-100 border-blue-300' :
                    d.is_available ? 'bg-emerald-50 border-emerald-200' :
                    'bg-slate-100 border-slate-200'
                  }`}>
                  <div className="font-medium">{d.date.slice(8)}</div>
                  <div className="text-[10px] text-slate-500">
                    {d.locked_by_order ? '已订' : d.is_available ? '可用' : '停用'}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
