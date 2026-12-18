'use client';

import { type ReactNode } from 'react';
import { CartProvider } from '@/features/cart/cart-provider';
import { useCart } from '@/features/cart/use-cart';
import { ChatWidget } from '@/features/chat/chat-widget';
import { CompareProvider } from '@/features/compare/compare-provider';
import { useWishlist } from '@/features/wishlist/wishlist-provider';
import { WishlistProvider } from '@/features/wishlist/wishlist-provider';
import { StoreFooter } from './store-footer';
import { StoreHeader } from './store-header';

export function StoreShell({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <WishlistProvider>
        <CompareProvider>
          <StoreFrame>{children}</StoreFrame>
        </CompareProvider>
      </WishlistProvider>
    </CartProvider>
  );
}

function StoreFrame({ children }: { children: ReactNode }) {
  const cart = useCart();
  const wishlist = useWishlist();

  return (
    <>
      <StoreHeader cartCount={cart.itemCount} wishlistCount={wishlist.items.length} />
      {children}
      <StoreFooter />
      <ChatWidget />
    </>
  );
}
