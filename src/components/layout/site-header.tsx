import { Suspense } from 'react';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { getCartCount } from '@/lib/cart';
import { MAX_QUERY_LENGTH } from '@/lib/shop-params';
import { HeaderSearch } from './header-search';
import { Logo } from './logo';

const navLinks = [
  { href: '/shop', label: 'Shop' },
  { href: '/#florist', label: 'AI florist' },
  { href: '/#story', label: 'Our story' },
];

function CartLink({ count }: { count?: number }) {
  const label =
    count === undefined
      ? 'Cart'
      : `Cart, ${count} ${count === 1 ? 'item' : 'items'}`;

  return (
    <Link
      href="/cart"
      aria-label={label}
      className="text-deep-olive hover:text-olive relative flex size-11 items-center justify-center"
    >
      <ShoppingCart aria-hidden="true" className="size-6" strokeWidth={1.5} />
      {count ? (
        <span
          aria-hidden="true"
          className="bg-terracotta text-cream absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-medium"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}

async function CartLinkWithCount() {
  return <CartLink count={await getCartCount()} />;
}

export function SiteHeader() {
  return (
    <header className="border-border bg-background border-b md:sticky md:top-0 md:z-40">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Logo />

        {/* On phones the nav gets its own row, so the logo and icons share the first one. */}
        <nav
          aria-label="Main"
          className="order-last w-full md:order-none md:w-auto"
        >
          <ul className="flex flex-wrap gap-x-7 gap-y-1">
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="text-deep-olive hover:text-olive inline-block py-2.5"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <HeaderSearch maxLength={MAX_QUERY_LENGTH} />
          <Suspense fallback={<CartLink />}>
            <CartLinkWithCount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
