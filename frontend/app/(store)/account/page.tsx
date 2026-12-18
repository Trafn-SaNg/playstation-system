import { Suspense } from 'react';
import AccountPage from '@/features/account/account-page';

export default function AccountRoute() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-muted/30 p-10 text-center text-sm text-muted-foreground">Đang mở cổng đăng nhập...</main>}>
      <AccountPage />
    </Suspense>
  );
}
