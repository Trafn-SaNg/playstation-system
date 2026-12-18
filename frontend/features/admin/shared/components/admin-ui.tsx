import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import Link from '@/components/app-link';

export function NavButton({
  active,
  href,
  icon: Icon,
  children,
}: {
  active: boolean;
  href: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      data-active={active}
      aria-current={active ? 'page' : undefined}
      className={`tech-admin-nav motion-press flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-300 ${active ? 'translate-x-1 bg-blue-600 font-semibold text-white shadow-[0_10px_30px_rgba(37,99,235,.22)]' : 'text-blue-100/65 hover:translate-x-1 hover:bg-white/5 hover:text-white'}`}
    >
      <Icon className="size-4" />
      {children}
    </Link>
  );
}

export function Metric({
  icon: Icon,
  label,
  value,
  note,
  danger = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
  danger?: boolean;
}) {
  return (
    <div data-spotlight className="motion-lift motion-sheen rounded-3xl border bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-lg">
      <div className={`grid size-10 place-items-center rounded-xl ${danger ? 'bg-amber-100 text-amber-700' : 'bg-blue-50 text-primary'}`}>
        <Icon className="size-5" />
      </div>
      <p className="mt-5 text-xs font-medium text-muted-foreground">{label}</p>
      <strong className="mt-1 block text-2xl tracking-tight">{value}</strong>
      <p className="mt-2 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}

export function FormField({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block space-y-1.5 text-xs font-semibold text-slate-600 ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
