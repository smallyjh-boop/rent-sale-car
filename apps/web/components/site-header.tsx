'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/use-auth';
import { Button } from '@repo/ui';

export function SiteHeader() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  return (
    <header className="border-b bg-white sticky top-0 z-10">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-bold text-lg">泰北租车</Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/vehicles" className="text-slate-600 hover:text-slate-900">找车</Link>
          {user ? (
            <>
              <Link href="/orders" className="text-slate-600 hover:text-slate-900">我的订单</Link>
              <Link href="/notifications" className="text-slate-600 hover:text-slate-900">通知</Link>
              <button onClick={async () => { await signOut(); router.push('/'); }}
                className="text-slate-500 hover:text-slate-900">退出</button>
            </>
          ) : (
            <Button size="sm" onClick={() => router.push('/login')}>登录</Button>
          )}
        </nav>
      </div>
    </header>
  );
}
