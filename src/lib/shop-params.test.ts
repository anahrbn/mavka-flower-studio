import { describe, expect, it } from 'vitest';
import { MAX_QUERY_LENGTH, parseShopParams } from './shop-params';

describe('parseShopParams', () => {
  it('reads known values regardless of case', () => {
    const result = parseShopParams({ occasion: 'birthday', sort: 'price_asc' });

    expect(result.filter.occasion).toBe('BIRTHDAY');
    expect(result.sort).toBe('PRICE_ASC');
  });

  it('ignores unknown values', () => {
    const result = parseShopParams({ occasion: 'banana', sort: 'cheapest' });

    expect(result.filter.occasion).toBeUndefined();
    expect(result.sort).toBe('FEATURED');
  });

  it('falls back to defaults when the URL is empty', () => {
    const result = parseShopParams({});
    expect(result.filter.occasion).toBeUndefined();
    expect(result.filter.query).toBeUndefined();
    expect(result.sort).toBe('FEATURED');
  });

  it('reads the search text and trims it', () => {
    const result = parseShopParams({ q: '  peony ' });
    expect(result.filter.query).toBe('peony');
  });

  it('ignores an empty or repeated search', () => {
    expect(parseShopParams({ q: '   ' }).filter.query).toBeUndefined();
    expect(parseShopParams({ q: ['a', 'b'] }).filter.query).toBeUndefined();
  });

  it('caps long search text', () => {
    const result = parseShopParams({ q: 'x'.repeat(500) });
    expect(result.filter.query).toHaveLength(MAX_QUERY_LENGTH);
  });
});
