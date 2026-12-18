'use client';

import {
  createContext,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CartItem, Product, Variant } from '@/types';

const STORAGE_KEY = 'playstation-system-cart';
const CART_EVENT = 'playstation-system-cart-updated';

export type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (product: Product, variant: Variant) => boolean;
  addItemQuantity: (product: Product, variant: Variant, quantity: number) => boolean;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clear: () => void;
  refreshFromProducts: (products: Product[]) => void;
};

export const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown;
    return Array.isArray(parsed) ? parsed as CartItem[] : [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const hydrated = useRef(false);
  const sourceId = useId();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      hydrated.current = true;
      setItems(readStoredCart());
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const sync = (event?: Event) => {
      if (event instanceof CustomEvent && event.detail === sourceId) return;
      setItems(readStoredCart());
    };
    window.addEventListener('storage', sync);
    window.addEventListener(CART_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(CART_EVENT, sync);
    };
  }, [sourceId]);

  const updateItems = useCallback((updater: (current: CartItem[]) => CartItem[]) => {
    setItems((current) => {
      const next = updater(current);
      if (hydrated.current) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: sourceId }));
      }
      return next;
    });
  }, [sourceId]);

  const addItem = useCallback((product: Product, variant: Variant) => {
    if (variant.available < 1) return false;
    updateItems((current) => {
      const existing = current.find((item) => item.variantId === variant.id);
      if (existing) {
        return current.map((item) => item.variantId === variant.id
          ? { ...item, quantity: Math.min(item.quantity + 1, variant.available), price: variant.price, available: variant.available }
          : item);
      }
      return [...current, {
        productId: product.id,
        productName: product.name,
        imageUrl: product.imageUrl,
        variantId: variant.id,
        variantName: variant.name,
        sku: variant.sku,
        price: variant.price,
        available: variant.available,
        quantity: 1,
      }];
    });
    return true;
  }, [updateItems]);

  const addItemQuantity = useCallback((product: Product, variant: Variant, quantity: number) => {
    if (variant.available < 1) return false;
    const amount = Math.max(1, Math.min(quantity, variant.available));
    updateItems((current) => {
      const existing = current.find((item) => item.variantId === variant.id);
      if (existing) {
        return current.map((item) => item.variantId === variant.id
          ? { ...item, quantity: Math.min(item.quantity + amount, variant.available), price: variant.price, available: variant.available }
          : item);
      }
      return [...current, {
        productId: product.id,
        productName: product.name,
        imageUrl: product.imageUrl,
        variantId: variant.id,
        variantName: variant.name,
        sku: variant.sku,
        price: variant.price,
        available: variant.available,
        quantity: amount,
      }];
    });
    return true;
  }, [updateItems]);

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    updateItems((current) => current.map((item) => {
      if (item.variantId !== variantId || item.available < 1) return item;
      return { ...item, quantity: Math.max(1, Math.min(quantity, item.available)) };
    }));
  }, [updateItems]);

  const removeItem = useCallback((variantId: string) => {
    updateItems((current) => current.filter((item) => item.variantId !== variantId));
  }, [updateItems]);
  const clear = useCallback(() => updateItems(() => []), [updateItems]);
  const refreshFromProducts = useCallback((products: Product[]) => {
    updateItems((current) => current.map((item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      const variant = product?.variants.find((candidate) => candidate.id === item.variantId);
      if (!product || !variant || product.active === false) return { ...item, available: 0 };
      return {
        ...item,
        productName: product.name,
        imageUrl: product.imageUrl,
        variantName: variant.name,
        sku: variant.sku,
        price: variant.price,
        available: variant.available,
        quantity: variant.available > 0 ? Math.min(item.quantity, variant.available) : item.quantity,
      };
    }));
  }, [updateItems]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    addItem,
    addItemQuantity,
    setQuantity,
    removeItem,
    clear,
    refreshFromProducts,
  }), [items, addItem, addItemQuantity, setQuantity, removeItem, clear, refreshFromProducts]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
