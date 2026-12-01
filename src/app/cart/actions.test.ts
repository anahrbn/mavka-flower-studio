// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CartLine } from '@/lib/cart';
import { addToCart } from './actions';

const { findUnique, getCart, saveCart } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  getCart: vi.fn(),
  saveCart: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ db: { productVariant: { findUnique } } }));
vi.mock('@/lib/stripe', () => ({ stripe: {} }));
vi.mock('@/lib/cart', () => ({
  MAX_QUANTITY: 10,
  getCart,
  saveCart,
  getCartItems: vi.fn(),
}));

function add(variantId: string | null, quantity?: string) {
  const formData = new FormData();
  if (variantId !== null) formData.set('variantId', variantId);
  if (quantity !== undefined) formData.set('quantity', quantity);
  return addToCart(null, formData);
}

let cart: CartLine[];

beforeEach(() => {
  vi.clearAllMocks();
  cart = [];
  getCart.mockImplementation(async () => cart);
  findUnique.mockResolvedValue({
    id: 'peony-classic',
    product: { name: 'Peony bouquet' },
  });
});

describe('addToCart', () => {
  it('adds a new line and reports the count', async () => {
    const result = await add('peony-classic', '2');

    expect(saveCart).toHaveBeenCalledWith([
      { variantId: 'peony-classic', quantity: 2 },
    ]);
    expect(result?.message).toBe(
      'Peony bouquet added to cart. 2 items in cart.',
    );
  });

  it('defaults to a quantity of one', async () => {
    await add('peony-classic');

    expect(saveCart).toHaveBeenCalledWith([
      { variantId: 'peony-classic', quantity: 1 },
    ]);
  });

  it('caps the quantity of an existing line', async () => {
    cart = [{ variantId: 'peony-classic', quantity: 9 }];

    await add('peony-classic', '5');

    expect(saveCart).toHaveBeenCalledWith([
      { variantId: 'peony-classic', quantity: 10 },
    ]);
  });

  it('rejects a variant that is not in the database', async () => {
    findUnique.mockResolvedValue(null);

    const result = await add('made-up');

    expect(result?.message).toBe('This bouquet is no longer available.');
    expect(saveCart).not.toHaveBeenCalled();
  });

  it.each(['0', '-1', '1.5', 'abc'])(
    'rejects the quantity %s',
    async (quantity) => {
      const result = await add('peony-classic', quantity);

      expect(result?.message).toBe('Something went wrong. Please try again.');
      expect(findUnique).not.toHaveBeenCalled();
      expect(saveCart).not.toHaveBeenCalled();
    },
  );

  it('rejects a missing variant', async () => {
    await add(null);

    expect(findUnique).not.toHaveBeenCalled();
    expect(saveCart).not.toHaveBeenCalled();
  });
});
