import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth/use-auth';

export const metadata: Metadata = {
  title: '平台管理后台登录',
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
