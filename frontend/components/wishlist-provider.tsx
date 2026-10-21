'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/lib/types';

const STORAGE_KEY = 'playstation-system-wishlist';

export function useWishlist() {
  const [items, setItems] = useState<Product[]>([]);
  const hydrated = useRef(false);

  useEffect(() => {
    let frame = 0;
    try { const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Product[]; frame = requestAnimationFrame(() => { setItems(parsed); hydrated.current = true; }); } catch { hydrated.current = true; }
    const sync = () => {
      try { setItems(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Product[]); } catch { setItems([]); }
    };
    window.addEventListener('storage', sync);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('storage', sync); };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  return useMemo(() => ({
    items,
    has: (id: string) => items.some((item) => item.id === id),
    toggle: (product: Product) => setItems((current) => current.some((item) => item.id === product.id)
      ? current.filter((item) => item.id !== product.id)
      : [...current, product]),
    clear: () => setItems([]),
  }), [items]);
}
