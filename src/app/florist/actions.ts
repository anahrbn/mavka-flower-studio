'use server';

import Anthropic from '@anthropic-ai/sdk';
import { formatPrice } from '@/lib/format';
import { getProducts } from '@/lib/products';
import { allowFloristRequest } from '@/lib/rate-limit';

const MAX_REQUEST_LENGTH = 500;

export type FloristPick = {
  slug: string;
  name: string;
  priceCents: number;
  imageUrl: string;
  imageAlt: string;
  variantId?: string;
  reason: string;
};

export type FloristState =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'success'; picks: FloristPick[] };

export async function askFlorist(
  _state: FloristState,
  formData: FormData,
): Promise<FloristState> {
  const request = String(formData.get('request') ?? '').trim();

  if (request.length < 3 || request.length > MAX_REQUEST_LENGTH) {
    return {
      status: 'error',
      message: 'Please describe the occasion in a few words.',
    };
  }

  if (!(await allowFloristRequest())) {
    return {
      status: 'error',
      message:
        'Our florist needs a short break. Please try again in a few minutes.',
    };
  }

  const { nodes: products } = await getProducts({ first: 48 });
  const catalog = products
    .map(
      (product) =>
        `- ${product.slug}: ${product.name}. ${product.description} ` +
        `Palette: ${product.palette.toLowerCase()}. ` +
        `Occasions: ${product.occasions.join(', ').toLowerCase()}. ` +
        `From ${formatPrice(product.fromPriceCents)}.`,
    )
    .join('\n');

  try {
    const response = await new Anthropic().messages.create({
      model: 'claude-haiku-5-5',
      max_tokens: 1024,
      system:
        'You are the florist at Mavka Flower Studio. Recommend up to three ' +
        'bouquets from the catalog below that best fit the customer request. ' +
        'Respect any budget they mention. Write each reason as one warm, ' +
        'specific sentence of at most 25 words, speaking to the customer directly.\n\n' +
        `Catalog:\n${catalog}`,
      tools: [
        {
          name: 'recommend_bouquets',
          description:
            'Returns up to three bouquets from the Mavka catalog that fit the ' +
            'customer request, each with a short reason shown to the customer.',
          input_schema: {
            type: 'object',
            properties: {
              picks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    slug: {
                      type: 'string',
                      enum: products.map((product) => product.slug),
                    },
                    reason: { type: 'string' },
                  },
                  required: ['slug', 'reason'],
                },
              },
            },
            required: ['picks'],
          },
        },
      ],
      tool_choice: { type: 'tool', name: 'recommend_bouquets' },
      messages: [{ role: 'user', content: request }],
    });

    const toolUse = response.content.find((block) => block.type === 'tool_use');
    const rawPicks = (toolUse?.input as { picks?: unknown })?.picks;
    if (!Array.isArray(rawPicks))
      throw new Error('Unexpected florist response');

    // The model's output is checked against the catalog before it reaches the page.
    const picks = rawPicks.flatMap(
      (pick: { slug?: unknown; reason?: unknown }) => {
        const product = products.find((item) => item.slug === pick.slug);
        if (!product || typeof pick.reason !== 'string') return [];

        return [
          {
            slug: product.slug,
            name: product.name,
            priceCents: product.fromPriceCents,
            imageUrl: product.imageUrl,
            imageAlt: product.imageAlt,
            variantId: product.variants[0]?.id,
            reason: pick.reason,
          },
        ];
      },
    );

    return { status: 'success', picks: picks.slice(0, 3) };
  } catch (error) {
    console.error(error);
    return {
      status: 'error',
      message: 'Our florist is busy right now. Please try again in a moment.',
    };
  }
}
