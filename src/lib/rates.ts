import { SUPPORTED_CURRENCY_CODES } from '../data/currencies';

export type RateSourceId = 'market' | 'ecb';

export interface RateSnapshot {
  rates: Record<string, number>;
  sourceId: RateSourceId;
  providerName: string;
  updatedAt: number;
  rateDate?: string;
  isFallback: boolean;
  isCached: boolean;
  supplementedCodes: string[];
}

export const RATE_SOURCE_META: Record<
  RateSourceId,
  { label: string; shortLabel: string; description: string }
> = {
  market: {
    label: '市场实时价',
    shortLabel: '市场实时',
    description: 'Coinbase 盘中实时中间价（自动定时刷新）',
  },
  ecb: {
    label: '央行参考价',
    shortLabel: '央行基准',
    description: 'Frankfurter / 欧洲央行官方每日参考汇率',
  },
};

/**
 * Emergency fallback rates (1 USD = X) used ONLY when offline on first visit with empty cache.
 */
export const EMERGENCY_FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  CNY: 7.25,
  GBP: 0.79,
  EUR: 0.92,
  JPY: 154.0,
  AUD: 1.54,
  CAD: 1.4,
  HKD: 7.78,
  SGD: 1.34,
  TWD: 32.5,
  KRW: 1400,
  CHF: 0.88,
  NZD: 1.69,
  MOP: 8.01,
  THB: 34.5,
  MYR: 4.45,
  IDR: 15900,
  PHP: 58.5,
  VND: 25400,
  INR: 84.5,
  AED: 3.6725,
  SAR: 3.75,
  RUB: 98.0,
  TRY: 34.5,
  BRL: 5.8,
  MXN: 20.2,
  SEK: 10.9,
  NOK: 11.1,
  DKK: 6.89,
  PLN: 4.08,
  CZK: 23.8,
  HUF: 385,
  ZAR: 18.1,
  ILS: 3.72,
  CLP: 970,
  COP: 4380,
};

async function fetchJsonWithTimeout(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs = 8000
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function extractNumericRates(raw: Record<string, unknown>): Record<string, number> {
  const result: Record<string, number> = { USD: 1 };
  for (const [key, value] of Object.entries(raw)) {
    const code = key.toUpperCase();
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(num) && num > 0) {
      result[code] = num;
    }
  }
  return result;
}

async function fetchCoinbaseMarket(
  fetchImpl: typeof fetch
): Promise<{ rates: Record<string, number>; providerName: string; rateDate?: string }> {
  const data = (await fetchJsonWithTimeout(
    'https://api.coinbase.com/v2/exchange-rates?currency=USD',
    fetchImpl
  )) as { data?: { rates?: Record<string, unknown> } };

  const rawRates = data?.data?.rates;
  if (!rawRates || typeof rawRates !== 'object') {
    throw new Error('Invalid Coinbase payload');
  }
  const rates = extractNumericRates(rawRates);
  if (!rates.CNY || !rates.EUR) {
    throw new Error('Incomplete Coinbase payload');
  }
  return { rates, providerName: 'Coinbase 市场实时', rateDate: undefined };
}

async function fetchFrankfurterEcb(
  fetchImpl: typeof fetch
): Promise<{ rates: Record<string, number>; providerName: string; rateDate?: string }> {
  const data = (await fetchJsonWithTimeout(
    'https://api.frankfurter.dev/v1/latest?base=USD',
    fetchImpl
  )) as { date?: string; rates?: Record<string, unknown> };

  const rawRates = data?.rates;
  if (!rawRates || typeof rawRates !== 'object') {
    throw new Error('Invalid Frankfurter payload');
  }
  const rates = extractNumericRates(rawRates);
  if (!rates.CNY || !rates.EUR) {
    throw new Error('Incomplete Frankfurter payload');
  }
  return {
    rates,
    providerName: 'Frankfurter 央行基准',
    rateDate: typeof data.date === 'string' ? data.date : undefined,
  };
}

async function fetchOpenErApi(
  fetchImpl: typeof fetch
): Promise<{ rates: Record<string, number>; providerName: string; rateDate?: string }> {
  const data = (await fetchJsonWithTimeout(
    'https://open.er-api.com/v6/latest/USD',
    fetchImpl
  )) as { result?: string; time_last_update_utc?: string; rates?: Record<string, unknown> };

  if (data?.result && data.result !== 'success') {
    throw new Error('open.er-api error response');
  }
  const rawRates = data?.rates;
  if (!rawRates || typeof rawRates !== 'object') {
    throw new Error('Invalid open.er-api payload');
  }
  const rates = extractNumericRates(rawRates);
  if (!rates.CNY || !rates.EUR) {
    throw new Error('Incomplete open.er-api payload');
  }
  return {
    rates,
    providerName: 'ExchangeRate-API',
    rateDate: data.time_last_update_utc,
  };
}

async function fetchJsDelivrCurrencyApi(
  fetchImpl: typeof fetch
): Promise<{ rates: Record<string, number>; providerName: string; rateDate?: string }> {
  const data = (await fetchJsonWithTimeout(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
    fetchImpl
  )) as { date?: string; usd?: Record<string, unknown> };

  const rawRates = data?.usd;
  if (!rawRates || typeof rawRates !== 'object') {
    throw new Error('Invalid jsDelivr currency-api payload');
  }
  const rates = extractNumericRates(rawRates);
  if (!rates.CNY || !rates.EUR) {
    throw new Error('Incomplete jsDelivr currency-api payload');
  }
  return {
    rates,
    providerName: 'Currency-API (CDN)',
    rateDate: typeof data.date === 'string' ? data.date : undefined,
  };
}

function findMissingSupportedCodes(rates: Record<string, number>): string[] {
  return SUPPORTED_CURRENCY_CODES.filter((code) => !rates[code]);
}

/**
 * Fetches live exchange rates for the requested source with transparent missing-currency
 * supplementation and automatic fallback chain.
 */
export async function fetchRates(
  sourceId: RateSourceId,
  fetchImpl: typeof fetch = fetch
): Promise<RateSnapshot> {
  const now = Date.now();
  const primaryLoader =
    sourceId === 'ecb' ? fetchFrankfurterEcb : fetchCoinbaseMarket;

  try {
    const primary = await primaryLoader(fetchImpl);
    const mergedRates: Record<string, number> = { ...primary.rates };
    const supplementedCodes: string[] = [];

    const missing = findMissingSupportedCodes(mergedRates);
    if (missing.length > 0) {
      try {
        const supplement = await fetchOpenErApi(fetchImpl);
        for (const code of missing) {
          if (supplement.rates[code]) {
            mergedRates[code] = supplement.rates[code];
            supplementedCodes.push(code);
          }
        }
      } catch {
        // Supplemental fetch is best-effort; primary rates remain valid
      }
    }

    return {
      rates: mergedRates,
      sourceId,
      providerName: primary.providerName,
      updatedAt: now,
      rateDate: 'rateDate' in primary ? primary.rateDate : undefined,
      isFallback: false,
      isCached: false,
      supplementedCodes,
    };
  } catch {
    // Primary failed — try fallback chain
    const fallbacks = [fetchOpenErApi, fetchJsDelivrCurrencyApi];
    for (const fallback of fallbacks) {
      try {
        const res = await fallback(fetchImpl);
        return {
          rates: res.rates,
          sourceId,
          providerName: `${res.providerName}（备用）`,
          updatedAt: now,
          rateDate: res.rateDate,
          isFallback: true,
          isCached: false,
          supplementedCodes: [],
        };
      } catch {
        continue;
      }
    }

    throw new Error('All exchange rate providers failed');
  }
}
