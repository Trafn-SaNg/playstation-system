'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Product } from '@/types';

const STORAGE_KEY = 'playstation-system-compare';

type CompareContextValue = {
  items: Product[];
  has: (id: string) => boolean;
  toggle: (product: Product) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CompareContext = createContext<CompareContextValue | null>(null);

function readStoredCompare() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown;
    return Array.isArray(parsed) ? (parsed as Product[]).slice(0, 3) : [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setItems(readStoredCompare()));
    const sync = () => setItems(readStoredCompare());
    window.addEventListener('storage', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback((updater: (current: Product[]) => Product[]) => {
    setItems((current) => {
      const next = updater(current).slice(0, 3);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const has = useCallback((id: string) => items.some((item) => item.id === id), [items]);
  const toggle = useCallback((product: Product) => {
    update((current) => current.some((item) => item.id === product.id)
      ? current.filter((item) => item.id !== product.id)
      : current.length < 3 ? [...current, product] : [...current.slice(1), product]);
  }, [update]);
  const remove = useCallback((id: string) => update((current) => current.filter((item) => item.id !== id)), [update]);
  const clear = useCallback(() => update(() => []), [update]);
  const value = useMemo(() => ({ items, has, toggle, remove, clear }), [items, has, toggle, remove, clear]);

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const compare = useContext(CompareContext);
  if (!compare) throw new Error('useCompare phải được dùng bên trong CompareProvider.');
  return compare;
}
