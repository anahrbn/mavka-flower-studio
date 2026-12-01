// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { askFlorist, type FloristState } from './actions';

const { create, allowFloristRequest } = vi.hoisted(() => ({
  create: vi.fn(),
  allowFloristRequest: vi.fn(),
}));

vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { create };
  },
}));

vi.mock('@/lib/rate-limit', () => ({ allowFloristRequest }));

vi.mock('@/lib/products', () => ({
  getProducts: async () => ({
    nodes: ['peony', 'rose', 'tulip', 'daisy'].map((name) => ({
      slug: name,
      name: `${name} bouquet`,
      description: `A ${name} bouquet.`,
      palette: 'PASTEL',
      occasions: ['BIRTHDAY'],
      fromPriceCents: 6500,
      imageUrl: `/images/${name}.webp`,
      imageAlt: name,
      variants: [{ id: `${name}-classic` }],
    })),
  }),
}));

const idle: FloristState = { status: 'idle' };

function ask(request: string) {
  const formData = new FormData();
  formData.set('request', request);
  return askFlorist(idle, formData);
}

function modelReturns(picks: unknown) {
  create.mockResolvedValue({
    content: [
      { type: 'tool_use', name: 'recommend_bouquets', input: { picks } },
    ],
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  allowFloristRequest.mockResolvedValue(true);
});

describe('askFlorist', () => {
  it('returns picks with catalog data, not model data', async () => {
    modelReturns([{ slug: 'peony', reason: 'Soft and romantic.' }]);

    const result = await ask('A birthday for my mom');

    expect(result).toEqual({
      status: 'success',
      picks: [
        {
          slug: 'peony',
          name: 'peony bouquet',
          priceCents: 6500,
          imageUrl: '/images/peony.webp',
          imageAlt: 'peony',
          variantId: 'peony-classic',
          reason: 'Soft and romantic.',
        },
      ],
    });
  });

  it('drops bouquets that are not in the catalog', async () => {
    modelReturns([
      { slug: 'made-up', reason: 'Does not exist.' },
      { slug: 'rose', reason: 'Classic.' },
      { slug: 'tulip' },
    ]);

    const result = await ask('An anniversary');

    expect(
      result.status === 'success' && result.picks.map((p) => p.slug),
    ).toEqual(['rose']);
  });

  it('returns at most three picks', async () => {
    modelReturns(
      ['peony', 'rose', 'tulip', 'daisy'].map((slug) => ({
        slug,
        reason: 'Lovely.',
      })),
    );

    const result = await ask('Cheer up a friend');

    expect(result.status === 'success' && result.picks).toHaveLength(3);
  });

  it.each(['', 'hi', 'x'.repeat(501)])(
    'rejects a request of length %#',
    async (request) => {
      const result = await ask(request);

      expect(result.status).toBe('error');
      expect(create).not.toHaveBeenCalled();
      expect(allowFloristRequest).not.toHaveBeenCalled();
    },
  );

  it('does not call the model when the rate limit is reached', async () => {
    allowFloristRequest.mockResolvedValue(false);

    const result = await ask('A birthday for my mom');

    expect(result).toMatchObject({
      status: 'error',
      message: expect.stringContaining('short break'),
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('shows a friendly message when the API fails', async () => {
    create.mockRejectedValue(new Error('overloaded'));

    const result = await ask('A birthday for my mom');

    expect(result).toMatchObject({
      status: 'error',
      message: expect.stringContaining('busy'),
    });
  });

  it('shows a friendly message when the response has no picks', async () => {
    create.mockResolvedValue({ content: [{ type: 'text', text: 'Hello' }] });

    const result = await ask('A birthday for my mom');

    expect(result.status).toBe('error');
  });
});
