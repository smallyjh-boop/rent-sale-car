import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth/use-auth';

export const metadata: Metadata = {
  title: '泰北租车 | Thai Rental Platform',
  description: '清迈 · 清莱 · 拜县 — 标准化租车与摩托车预订平台',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
