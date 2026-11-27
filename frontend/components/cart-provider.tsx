'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { CartItem, Product, Variant } from '@/lib/types';

const STORAGE_KEY = 'playstation-system-cart';
const CART_EVENT = 'playstation-system-cart-updated';

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const hydrated = useRef(false);
  const sourceId = useId();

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
    const sync = (event?: Event) => {
      if (event instanceof CustomEvent && event.detail === sourceId) return;
      try { setItems(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as CartItem[]); } catch { setItems([]); }
    };
    window.addEventListener('storage', sync);
    window.addEventListener(CART_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(CART_EVENT, sync);
    };
  }, [sourceId]);

  const updateItems = (updater: (current: CartItem[]) => CartItem[]) => setItems((current) => {
    const next = updater(current);
    if (hydrated.current) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: sourceId }));
    }
    return next;
  });

  return {
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    addItem: (product: Product, variant: Variant) => updateItems((current) => {
      if (variant.available < 1) return current;
      const existing = current.find((item) => item.variantId === variant.id);
      if (existing) return current.map((item) => item.variantId === variant.id ? { ...item, quantity: Math.min(item.quantity + 1, variant.available) } : item);
      return [...current, { productId: product.id, productName: product.name, imageUrl: product.imageUrl, variantId: variant.id, variantName: variant.name, sku: variant.sku, price: variant.price, available: variant.available, quantity: 1 }];
    }),
    addItemQuantity: (product: Product, variant: Variant, quantity: number) => updateItems((current) => {
      if (variant.available < 1) return current;
      const amount = Math.max(1, Math.min(quantity, variant.available));
      const existing = current.find((item) => item.variantId === variant.id);
      if (existing) return current.map((item) => item.variantId === variant.id ? { ...item, quantity: Math.min(item.quantity + amount, variant.available) } : item);
      return [...current, { productId: product.id, productName: product.name, imageUrl: product.imageUrl, variantId: variant.id, variantName: variant.name, sku: variant.sku, price: variant.price, available: variant.available, quantity: amount }];
    }),
    setQuantity: (variantId: string, quantity: number) => updateItems((current) => current
      .filter((item) => item.variantId !== variantId || item.available > 0)
      .map((item) => item.variantId === variantId ? { ...item, quantity: Math.max(1, Math.min(quantity, item.available)) } : item)),
    removeItem: (variantId: string) => updateItems((current) => current.filter((item) => item.variantId !== variantId)),
    clear: () => updateItems(() => []),
  };
}
