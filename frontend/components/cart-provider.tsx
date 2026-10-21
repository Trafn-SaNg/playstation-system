'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CartItem, Product, Variant } from '@/lib/types';

const STORAGE_KEY = 'playstation-system-cart';

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const hydrated = useRef(false);

  useEffect(() => {
    let frame = 0;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) as CartItem[] : [];
      frame = requestAnimationFrame(() => {
        hydrated.current = true;
        setItems(parsed);
      });
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      hydrated.current = true;
    }
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const sync = () => {
      try { setItems(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as CartItem[]); } catch { setItems([]); }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (hydrated.current) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  }, [items]);

  return useMemo(() => ({
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    addItem: (product: Product, variant: Variant) => setItems((current) => {
      const existing = current.find((item) => item.variantId === variant.id);
      if (existing) return current.map((item) => item.variantId === variant.id ? { ...item, quantity: Math.min(item.quantity + 1, variant.available) } : item);
      return [...current, { productId: product.id, productName: product.name, imageUrl: product.imageUrl, variantId: variant.id, variantName: variant.name, sku: variant.sku, price: variant.price, available: variant.available, quantity: 1 }];
    }),
    setQuantity: (variantId: string, quantity: number) => setItems((current) => current.map((item) => item.variantId === variantId ? { ...item, quantity: Math.max(1, Math.min(quantity, item.available)) } : item)),
    removeItem: (variantId: string) => setItems((current) => current.filter((item) => item.variantId !== variantId)),
    clear: () => setItems([]),
  }), [items]);
}
