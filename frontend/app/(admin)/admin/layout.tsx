import { AdminGuard } from '@/features/admin/shared/admin-guard';

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AdminGuard>{children}</AdminGuard>;
}
