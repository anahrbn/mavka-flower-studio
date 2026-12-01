'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCart, getCartItems, MAX_QUANTITY, saveCart } from '@/lib/cart';
import { db } from '@/lib/db';
import { formatSize } from '@/lib/format';
import { siteUrl } from '@/lib/site';
import { stripe } from '@/lib/stripe';

export type AddToCartState = { message: string } | null;

export async function addToCart(
  _state: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  const variantId = formData.get('variantId');
  const quantity = Number(formData.get('quantity') ?? 1);

  if (
    typeof variantId !== 'string' ||
    !Number.isInteger(quantity) ||
    quantity < 1
  ) {
    return { message: 'Something went wrong. Please try again.' };
  }

  // Form values can be edited in the browser, so the variant is checked in the database.
  const variant = await db.productVariant.findUnique({
    where: { id: variantId },
    include: { product: true },
  });
  if (!variant) return { message: 'This bouquet is no longer available.' };

  const cart = await getCart();
  const line = cart.find((item) => item.variantId === variantId);

  if (line) {
    line.quantity = Math.min(line.quantity + quantity, MAX_QUANTITY);
  } else {
    cart.push({ variantId, quantity: Math.min(quantity, MAX_QUANTITY) });
  }

  await saveCart(cart);

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return {
    message: `${variant.product.name} added to cart. ${count} ${count === 1 ? 'item' : 'items'} in cart.`,
  };
}
export async function updateCartItem(variantId: string, quantity: number) {
  if (
    typeof variantId !== 'string' ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return;
  }

  const cart = await getCart();
  await saveCart(
    cart.map((line) =>
      line.variantId === variantId ? { ...line, quantity } : line,
    ),
  );
}

export async function removeFromCart(variantId: string) {
  if (typeof variantId !== 'string') return;

  const cart = await getCart();
  await saveCart(cart.filter((line) => line.variantId !== variantId));
}

function deliveryDateOptions() {
  const timeZone = 'America/New_York';
  const label = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const value = new Intl.DateTimeFormat('en-CA', { timeZone });
  const day = 24 * 60 * 60 * 1000;

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.now() + (index + 1) * day);
    // Stripe only accepts letters and digits in dropdown values.
    return {
      label: label.format(date),
      value: value.format(date).replaceAll('-', ''),
    };
  });
}

export async function checkout() {
  const items = await getCartItems();
  if (items.length === 0) redirect('/cart');

  const origin = (await headers()).get('origin') ?? siteUrl;

  // Prices come from the database, never from the browser.
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: items.map(({ quantity, variant }) => ({
      quantity,
      price_data: {
        currency: 'usd',
        unit_amount: variant.priceCents,
        product_data: {
          name: `${variant.product.name}, ${formatSize(variant.size)}`,
          images: [new URL(variant.product.imageUrl, siteUrl).toString()],
        },
      },
    })),
    shipping_address_collection: { allowed_countries: ['US'] },
    custom_fields: [
      {
        key: 'deliveryDate',
        label: { type: 'custom', custom: 'Delivery date' },
        type: 'dropdown',
        dropdown: { options: deliveryDateOptions() },
      },
      {
        key: 'deliveryTime',
        label: { type: 'custom', custom: 'Delivery time' },
        type: 'dropdown',
        dropdown: {
          options: [
            { label: 'Morning, 9 am to 12 pm', value: 'morning' },
            { label: 'Afternoon, 12 to 4 pm', value: 'afternoon' },
            { label: 'Evening, 4 to 8 pm', value: 'evening' },
          ],
        },
      },
      {
        key: 'cardMessage',
        label: { type: 'custom', custom: 'Card message' },
        type: 'text',
        optional: true,
        text: { maximum_length: 255 },
      },
    ],
    success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/cart`,
  });

  if (!session.url) throw new Error('Stripe did not return a checkout URL');
  redirect(session.url);
}

export async function clearCart() {
  await saveCart([]);
}
