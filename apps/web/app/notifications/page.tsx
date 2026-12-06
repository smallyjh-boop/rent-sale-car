'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/client/api';
import { useAuth } from '@/lib/auth/use-auth';
import { Badge, Button, Card } from '@repo/ui';
import type { Notification } from '@repo/database';
import { SiteHeader } from '@/components/site-header';

export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    apiFetch<Notification[]>('/notifications')
      .then(d => { setItems(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [user]);

  async function markRead(id: string) {
    await apiFetch('/notifications/' + id + '/read', { method: 'POST' });
    setItems(items.map(n => n.id === id ? { ...n, is_read: true } : n));
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-3">
        {loading ? <div className="py-20 text-center text-slate-500">加载中...</div> :
         items.length === 0 ? <div className="py-20 text-center text-slate-500">暂无通知</div> :
         items.map(n => (
           <Card key={n.id} className={`p-4 ${n.is_read ? 'opacity-60' : ''}`}>
             <div className="flex justify-between items-start gap-3">
               <div className="flex-1">
                 <div className="flex items-center gap-2">
                   <h3 className="font-medium">{n.title}</h3>
                   {!n.is_read && <Badge tone="info">新</Badge>}
                 </div>
                 {n.body && <p className="text-sm text-slate-600 mt-1">{n.body}</p>}
                 <p className="text-xs text-slate-400 mt-1">{n.created_at.slice(0, 16).replace('T', ' ')}</p>
               </div>
               {!n.is_read && (
                 <Button size="sm" variant="outline" onClick={() => markRead(n.id)}>标为已读</Button>
               )}
             </div>
           </Card>
         ))}
      </div>
    </div>
  );
}
