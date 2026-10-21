'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/lib/types';

const STORAGE_KEY = 'playstation-system-compare';

export function useCompare() {
  const [items, setItems] = useState<Product[]>([]);
  const hydrated = useRef(false);

  useEffect(() => {
    let frame = 0;
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Product[];
      frame = requestAnimationFrame(() => { setItems(parsed.slice(0, 3)); hydrated.current = true; });
    } catch { hydrated.current = true; }
    const sync = () => { try { setItems((JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Product[]).slice(0, 3)); } catch { setItems([]); } };
    window.addEventListener('storage', sync);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('storage', sync); };
  }, []);

  useEffect(() => { if (hydrated.current) localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }, [items]);

  return useMemo(() => ({
    items,
    has: (id: string) => items.some((item) => item.id === id),
    toggle: (product: Product) => setItems((current) => current.some((item) => item.id === product.id)
      ? current.filter((item) => item.id !== product.id)
      : current.length < 3 ? [...current, product] : [...current.slice(1), product]),
    remove: (id: string) => setItems((current) => current.filter((item) => item.id !== id)),
    clear: () => setItems([]),
  }), [items]);
}
