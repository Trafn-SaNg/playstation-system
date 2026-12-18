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

const STORAGE_KEY = 'playstation-system-wishlist';

type WishlistContextValue = {
  items: Product[];
  has: (id: string) => boolean;
  toggle: (product: Product) => void;
  clear: () => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

function readStoredWishlist() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown;
    return Array.isArray(parsed) ? parsed as Product[] : [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setItems(readStoredWishlist()));
    const sync = () => setItems(readStoredWishlist());
    window.addEventListener('storage', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const update = useCallback((updater: (current: Product[]) => Product[]) => {
    setItems((current) => {
      const next = updater(current);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const has = useCallback((id: string) => items.some((item) => item.id === id), [items]);
  const toggle = useCallback((product: Product) => {
    update((current) => current.some((item) => item.id === product.id)
      ? current.filter((item) => item.id !== product.id)
      : [...current, product]);
  }, [update]);
  const clear = useCallback(() => update(() => []), [update]);
  const value = useMemo(() => ({ items, has, toggle, clear }), [items, has, toggle, clear]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const wishlist = useContext(WishlistContext);
  if (!wishlist) throw new Error('useWishlist phải được dùng bên trong WishlistProvider.');
  return wishlist;
}
