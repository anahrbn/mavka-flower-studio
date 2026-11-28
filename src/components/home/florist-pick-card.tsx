import Image from 'next/image';
import Link from 'next/link';
import type { FloristPick } from '@/app/florist/actions';
import { AddToCartButton } from '@/components/product/add-to-cart-button';
import { formatPrice } from '@/lib/format';

export function FloristPickCard({ pick }: { pick: FloristPick }) {
  return (
    <article className="bg-cream text-deep-olive group relative flex h-full flex-col overflow-hidden rounded-t-full [--ring:var(--color-deep-olive)]">
      <div className="bg-sage-mist relative aspect-[4/5]">
        <Image
          src={pick.imageUrl}
          alt={pick.imageAlt}
          fill
          sizes="(min-width: 640px) 33vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-heading text-xl font-medium">
              <Link
                href={`/shop/${pick.slug}`}
                className="focus-visible:after:outline-ring after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4"
              >
                {pick.name}
              </Link>
            </h3>
            <p>{formatPrice(pick.priceCents)}</p>
          </div>
          {pick.variantId && (
            <AddToCartButton
              variantId={pick.variantId}
              productName={pick.name}
            />
          )}
        </div>
        <p className="text-sm leading-relaxed">{pick.reason}</p>
      </div>
    </article>
  );
}
