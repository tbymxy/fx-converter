import { describe, expect, it, vi } from 'vitest';
import { fetchRates } from '../src/lib/rates';

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('fetchRates multi-source engine', () => {
  it('fetches live market rates from Coinbase when sourceId is market', async () => {
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('api.coinbase.com')) {
        return mockJsonResponse({
          data: {
            currency: 'USD',
            rates: {
              USD: '1.0',
              CNY: '7.2415',
              EUR: '0.921',
              GBP: '0.785',
              JPY: '153.2',
              AUD: '1.53',
              CAD: '1.39',
              HKD: '7.78',
              SGD: '1.34',
            },
          },
        });
      }
      if (url.includes('open.er-api.com')) {
        return mockJsonResponse({
          result: 'success',
          rates: {
            USD: 1,
            CNY: 7.25,
            EUR: 0.92,
            TWD: 32.4,
            AED: 3.6725,
          },
        });
      }
      return mockJsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const snapshot = await fetchRates('market', mockFetch);
    expect(snapshot.sourceId).toBe('market');
    expect(snapshot.isFallback).toBe(false);
    expect(snapshot.rates.CNY).toBe(7.2415); // Preserves primary Coinbase rate
    expect(snapshot.rates.TWD).toBe(32.4); // Supplemented missing currency
    expect(snapshot.supplementedCodes).toContain('TWD');
  });

  it('fetches ECB rates from Frankfurter and merges missing currencies cleanly', async () => {
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('api.frankfurter.dev')) {
        return mockJsonResponse({
          base: 'USD',
          date: '2026-12-28',
          rates: {
            CNY: 7.2108,
            EUR: 0.9195,
            GBP: 0.7842,
            JPY: 152.8,
          },
        });
      }
      if (url.includes('open.er-api.com')) {
        return mockJsonResponse({
          result: 'success',
          rates: {
            USD: 1,
            CNY: 7.29, // Must NOT overwrite Frankfurter's CNY
            EUR: 0.93,
            TWD: 32.51,
            VND: 25410,
          },
        });
      }
      return mockJsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const snapshot = await fetchRates('ecb', mockFetch);
    expect(snapshot.sourceId).toBe('ecb');
    expect(snapshot.isFallback).toBe(false);
    expect(snapshot.rateDate).toBe('2026-12-28');
    expect(snapshot.rates.CNY).toBe(7.2108);
    expect(snapshot.rates.TWD).toBe(32.51);
    expect(snapshot.supplementedCodes).toContain('TWD');
    expect(snapshot.supplementedCodes).not.toContain('CNY');
  });

  it('falls back to open.er-api and then jsDelivr CDN when primary fails', async () => {
    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes('api.coinbase.com')) {
        throw new Error('Network error');
      }
      if (url.includes('open.er-api.com')) {
        return mockJsonResponse({}, 503);
      }
      if (url.includes('cdn.jsdelivr.net')) {
        return mockJsonResponse({
          date: '2026-12-29',
          usd: {
            cny: 7.23,
            eur: 0.92,
            jpy: 153.5,
          },
        });
      }
      return mockJsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const snapshot = await fetchRates('market', mockFetch);
    expect(snapshot.isFallback).toBe(true);
    expect(snapshot.rates.CNY).toBe(7.23);
    expect(snapshot.providerName).toContain('CDN');
  });

  it('throws cleanly when every upstream provider fails', async () => {
    const mockFetch = vi.fn(async () => {
      throw new Error('Offline');
    }) as unknown as typeof fetch;

    await expect(fetchRates('market', mockFetch)).rejects.toThrow(
      'All exchange rate providers failed'
    );
  });
});
