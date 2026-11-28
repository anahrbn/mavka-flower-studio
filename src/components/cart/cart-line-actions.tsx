'use client';

import { useOptimistic, useTransition } from 'react';
import { removeFromCart, updateCartItem } from '@/app/cart/actions';
import { QuantityStepper } from '@/components/product/quantity-stepper';

type CartLineActionsProps = {
  variantId: string;
  quantity: number;
  productName: string;
};

export function CartLineActions({
  variantId,
  quantity,
  productName,
}: CartLineActionsProps) {
  const [isPending, startTransition] = useTransition();
  const [optimisticQuantity, setOptimisticQuantity] = useOptimistic(quantity);

  function changeQuantity(next: number) {
    startTransition(async () => {
      setOptimisticQuantity(next);
      await updateCartItem(variantId, next);
    });
  }

  function remove() {
    startTransition(async () => {
      await removeFromCart(variantId);
      document.getElementById('cart-title')?.focus();
    });
  }

  return (
    <div className="flex items-center gap-4" aria-busy={isPending}>
      <QuantityStepper
        value={optimisticQuantity}
        onChange={changeQuantity}
        label={`Quantity, ${productName}`}
      />
      <button
        type="button"
        onClick={remove}
        className="text-deep-olive hover:text-olive min-h-11 px-2 underline underline-offset-4"
      >
        Remove<span className="sr-only"> {productName}</span>
      </button>
    </div>
  );
}
