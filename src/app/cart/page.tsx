import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { cn } from 'cn';
import { CartLineActions } from '@/components/cart/cart-line-actions';
import { buttonVariants } from '@/components/ui/button';
import { getCartItems } from '@/lib/cart';
import { formatPrice, formatSize } from '@/lib/format';
import { checkout } from '@/app/cart/actions';
import { CheckoutButton } from '@/components/cart/checkout-button';

export const metadata: Metadata = {
  title: 'Cart',
  robots: { index: false },
};

export default function CartPage() {
  return (
    <section
      aria-labelledby="cart-title"
      className="mx-auto max-w-4xl px-6 py-16"
    >
      <h1
        id="cart-title"
        tabIndex={-1}
        className="font-heading text-deep-olive text-4xl md:text-5xl"
      >
        Your cart
      </h1>

      <Suspense fallback={<p className="mt-8">Loading your cart…</p>}>
        <CartContents />
      </Suspense>
    </section>
  );
}

async function CartContents() {
  const items = await getCartItems();

  if (items.length === 0) {
    return (
      <div className="mt-8">
        <p>
          Your cart is empty. Pick a bouquet you love, and it will wait for you
          here.
        </p>
        <Link
          href="/shop"
          className={cn(buttonVariants({ size: 'lg' }), 'mt-6')}
        >
          Browse bouquets
        </Link>
      </div>
    );
  }

  const subtotal = items.reduce(
    (sum, item) => sum + item.variant.priceCents * item.quantity,
    0,
  );

  return (
    <>
      <ul className="divide-border border-border mt-8 divide-y border-y">
        {items.map(({ variantId, quantity, variant }) => (
          <li key={variantId} className="flex gap-5 py-6">
            <div className="bg-sage-mist relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-t-full">
              <Image
                src={variant.product.imageUrl}
                alt=""
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-heading text-deep-olive text-xl">
                  <Link href={`/shop/${variant.product.slug}`}>
                    {variant.product.name}
                  </Link>
                </h2>
                <p className="text-sm">
                  {formatSize(variant.size)} · {variant.stems} stems
                </p>   
                <p className="mt-1">{formatPrice(variant.priceCents)}</p>
              </div>

              <CartLineActions
                variantId={variantId}
                quantity={quantity}
                productName={variant.product.name}
              />
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col items-end gap-2">
        <p aria-live="polite" className="text-lg">
          Subtotal{' '}
          <span className="font-heading text-deep-olive ml-2 text-2xl">
            {formatPrice(subtotal)}
          </span>
        </p>
        <p className="text-sm">Delivery is calculated at checkout.</p>
        <form action={checkout}>
          <CheckoutButton />
        </form>
      </div>
    </>
  );
}
