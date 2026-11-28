import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from 'cn';
import { ClearCart } from '@/components/cart/clear-cart';
import { buttonVariants } from '@/components/ui/button';
import { formatPrice } from '@/lib/format';
import type { SearchParams } from '@/lib/shop-params';
import { stripe } from '@/lib/stripe';
import { connection } from 'next/server';

export const metadata: Metadata = {
  title: 'Order confirmed',
  robots: { index: false },
};

type SuccessPageProps = {
  searchParams: Promise<SearchParams>;
};

export default function SuccessPage({ searchParams }: SuccessPageProps) {
  return (
    <section
      aria-labelledby="success-title"
      className="mx-auto max-w-2xl px-6 py-24 text-center"
    >
      <Suspense fallback={<p>Confirming your order…</p>}>
        <OrderConfirmation searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function OrderConfirmation({ searchParams }: SuccessPageProps) {
  // Every confirmation is unique, so this always renders at request time.
  await connection();
  const { session_id: sessionId } = await searchParams;
  if (typeof sessionId !== 'string') notFound();

  // The session ID comes from the URL, so the payment is confirmed with Stripe.
  const session = await stripe.checkout.sessions
    .retrieve(sessionId)
    .catch(() => null);
  if (!session || session.payment_status !== 'paid') notFound();

  const firstName = session.customer_details?.name?.split(' ')[0];

  return (
    <>
      <ClearCart />
      <h1
        id="success-title"
        className="font-heading text-deep-olive text-4xl md:text-5xl"
      >
        Thank you{firstName ? `, ${firstName}` : ''}!
      </h1>
      <p className="mt-4">
        Your order of {formatPrice(session.amount_total ?? 0)} is confirmed.
        We’ll start arranging your bouquet right away.
      </p>
      <p className="mt-2 text-sm">
        This is a demo store, so no money was charged and nothing will be
        delivered.
      </p>
      <Link href="/shop" className={cn(buttonVariants({ size: 'lg' }), 'mt-8')}>
        Keep browsing
      </Link>
    </>
  );
}
