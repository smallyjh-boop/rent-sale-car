'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { useAuth } from '@/lib/auth/use-auth';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<{ vehicles: { make: string; model: string }; status: string } | null>(null);
  const [ratingVehicle, setRatingVehicle] = useState(5);
  const [ratingService, setRatingService] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    apiFetch<{ vehicles: { make: string; model: string }; status: string }>('/orders/' + id)
      .then(setOrder).catch(e => setError(e.message));
  }, [id, user]);

  async function submit() {
    setSaving(true); setError('');
    try {
      await apiFetch('/orders/' + id + '/review', {
        method: 'POST',
        body: JSON.stringify({
          ratingVehicle, ratingService,
          ratingOverall: Math.round((ratingVehicle + ratingService) / 2),
          comment: comment || undefined,
        }),
      });
      router.push('/orders/' + id);
    } catch (e) {
      setError(e instanceof Error ? e.message : '提交失败');
      setSaving(false);
    }
  }

  if (!order) return <div className="min-h-screen flex items-center justify-center">加载中...</div>;

  const Stars = ({ value, onChange }: { value: number; onChange: (n: number) => void }) => (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button" onClick={() => onChange(n)}
          className={`text-2xl ${n <= value ? 'text-yellow-500' : 'text-slate-300'}`}>★</button>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-2xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">评价</h1>
          <Button variant="outline" size="sm" onClick={() => router.push('/orders/' + id)}>返回订单</Button>
        </div>
      </header>
      <div className="mx-auto max-w-2xl px-4 py-6">
        <Card>
          <CardHeader><CardTitle>{order.vehicles.make} {order.vehicles.model}</CardTitle></CardHeader>
          <CardContent className="space-y-5">
            <div>
              <label className="text-sm font-medium">车辆状况</label>
              <div className="mt-1"><Stars value={ratingVehicle} onChange={setRatingVehicle} /></div>
            </div>
            <div>
              <label className="text-sm font-medium">服务态度</label>
              <div className="mt-1"><Stars value={ratingService} onChange={setRatingService} /></div>
            </div>
            <div>
              <label className="text-sm font-medium">评价内容（可选）</label>
              <textarea value={comment} onChange={e => setComment(e.target.value)} rows={4}
                placeholder="车况如何？服务怎么样？"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button className="w-full" onClick={submit} loading={saving}>提交评价</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
