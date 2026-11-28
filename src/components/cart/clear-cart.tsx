'use client';

import { useEffect } from 'react';
import { clearCart } from '@/app/cart/actions';

// Cookies can only change in a Server Action, not while a page renders.
export function ClearCart() {
  useEffect(() => {
    void clearCart();
  }, []);

  return null;
}
