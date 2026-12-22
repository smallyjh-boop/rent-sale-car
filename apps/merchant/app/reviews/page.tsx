'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@repo/ui';

interface Review {
  id: string;
  rating_vehicle: number | null;
  rating_service: number | null;
  rating_overall: number;
  comment: string | null;
  reply: string | null;
  replied_at: string | null;
  created_at: string;
  users: { full_name: string; avatar_url: string | null } | null;
  orders: { order_number: string; pickup_date: string; return_date: string } | null;
  vehicles: { make: string; model: string } | null;
}

interface Summary {
  rating_avg: number;
  review_count: number;
  replied: number;
  unreplied: number;
  distribution: Record<string, number>;
}

function Stars({ value, size = 'md' }: { value: number; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'text-sm' : 'text-lg';
  return (
    <span className={`${cls} text-yellow-500`}>
      {'★'.repeat(Math.round(value))}{'☆'.repeat(5 - Math.round(value))}
    </span>
  );
}

export default function MerchantReviewsPage() {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unreplied' | 'replied'>('all');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    try {
      const res = await fetch('/api/v1/merchant/reviews', { credentials: 'include' });
      const j = await res.json();
      if (j.success) {
        setSummary(j.data.summary);
        setReviews(j.data.reviews);
      } else {
        setError(j.error?.message ?? '加载失败');
      }
    } catch {
      setError('网络错误');
    }
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function submitReply(id: string) {
    if (!replyText.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/v1/merchant/reviews/${id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reply: replyText }),
      });
      const j = await res.json();
      if (!j.success) throw new Error(j.error?.message ?? '回复失败');
      setReplyingId(null);
      setReplyText('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : '回复失败');
    }
    setSaving(false);
  }

  const filtered = reviews.filter(r => {
    if (filter === 'unreplied') return !r.reply;
    if (filter === 'replied') return !!r.reply;
    return true;
  });

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-5xl px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">评价管理</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push('/orders')}>订单</Button>
            <Button variant="outline" size="sm" onClick={() => router.push('/vehicles')}>车队</Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {summary && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-slate-500">综合评分</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <p className="text-3xl font-bold">{Number(summary.rating_avg).toFixed(1)}</p>
                    <Stars value={Number(summary.rating_avg)} />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">共 {summary.review_count} 条评价</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-slate-500">待回复</p>
                  <p className={`text-3xl font-bold mt-1 ${summary.unreplied > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {summary.unreplied}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">已回复 {summary.replied} 条</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-slate-500">评分分布</p>
                  <div className="mt-2 space-y-1">
                    {[5, 4, 3, 2, 1].map(star => {
                      const count = summary.distribution[String(star)] ?? 0;
                      const total = summary.review_count || 1;
                      const pct = Math.round((count / total) * 100);
                      return (
                        <div key={star} className="flex items-center gap-2 text-xs">
                          <span className="w-6 text-slate-500">{star}★</span>
                          <div className="flex-1 h-1.5 bg-slate-100 rounded overflow-hidden">
                            <div className="h-full bg-yellow-400" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-6 text-right text-slate-400">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="flex gap-2">
              {[
                { k: 'all', label: '全部' },
                { k: 'unreplied', label: `待回复 (${summary.unreplied})` },
                { k: 'replied', label: '已回复' },
              ].map(o => (
                <button
                  key={o.k}
                  onClick={() => setFilter(o.k as typeof filter)}
                  className={`px-3 py-1.5 rounded-lg border text-sm ${
                    filter === o.k ? 'border-brand-600 bg-brand-50 font-medium text-brand-700' : 'border-slate-300 text-slate-600'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </>
        )}

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center text-slate-500">
              {reviews.length === 0 ? '暂无评价' : '当前筛选下没有评价'}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map(r => (
              <Card key={r.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle>{r.users?.full_name ?? '匿名用户'}</CardTitle>
                        <Badge tone={r.reply ? 'success' : 'warning'}>
                          {r.reply ? '已回复' : '待回复'}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {r.vehicles ? `${r.vehicles.make} ${r.vehicles.model} · ` : ''}
                        {r.created_at.slice(0, 10)}
                        {r.orders ? ` · 订单 ${r.orders.order_number}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <Stars value={Number(r.rating_overall)} />
                      <div className="text-xs text-slate-400 mt-1">
                        车况 {r.rating_vehicle ?? '-'} · 服务 {r.rating_service ?? '-'}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {r.comment && (
                    <p className="text-sm text-slate-700 mb-3 whitespace-pre-wrap">{r.comment}</p>
                  )}

                  {r.reply ? (
                    <div className="rounded-lg bg-slate-50 border-l-2 border-brand-500 p-3">
                      <p className="text-xs font-medium text-slate-500 mb-1">商家回复</p>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">{r.reply}</p>
                      {r.replied_at && (
                        <p className="text-xs text-slate-400 mt-1">{r.replied_at.slice(0, 16).replace('T', ' ')}</p>
                      )}
                    </div>
                  ) : replyingId === r.id ? (
                    <div className="space-y-2">
                      <textarea
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        rows={3}
                        maxLength={500}
                        placeholder="回复用户评价，说明情况或表达感谢..."
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-slate-400">{replyText.length}/500</span>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => { setReplyingId(null); setReplyText(''); }}>
                            取消
                          </Button>
                          <Button size="sm" onClick={() => submitReply(r.id)} loading={saving} disabled={!replyText.trim()}>
                            提交回复
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => { setReplyingId(r.id); setReplyText(''); }}>
                      回复评价
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
