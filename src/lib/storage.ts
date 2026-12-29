import { DEFAULT_CURRENCY_CODES, CURRENCY_MAP } from '../data/currencies';
import type { RateSnapshot, RateSourceId } from './rates';

export type ThemeMode = 'light' | 'dark';

export interface UserPreferences {
  selectedCodes: string[];
  activeCurrency: string;
  amountText: string;
  sourceId: RateSourceId;
  theme: ThemeMode;
  panelOpen: boolean;
}

const PREFS_KEY = 'fxflow:prefs:v1';
const CACHE_KEY_PREFIX = 'fxflow:rates:v1:';

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

export function getDefaultPreferences(): UserPreferences {
  return {
    selectedCodes: [...DEFAULT_CURRENCY_CODES],
    activeCurrency: 'CNY',
    amountText: '100',
    sourceId: 'market',
    theme: 'light',
    panelOpen: true,
  };
}

export function loadPreferences(): UserPreferences {
  const defaults = getDefaultPreferences();
  const storage = getStorage();
  if (!storage) return defaults;

  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;

    const validCodes = Array.isArray(parsed.selectedCodes)
      ? parsed.selectedCodes.filter(
          (code): code is string =>
            typeof code === 'string' && Boolean(CURRENCY_MAP[code])
        )
      : defaults.selectedCodes;

    const selectedCodes =
      validCodes.length >= 2 ? Array.from(new Set(validCodes)) : defaults.selectedCodes;

    const activeCurrency =
      typeof parsed.activeCurrency === 'string' &&
      selectedCodes.includes(parsed.activeCurrency)
        ? parsed.activeCurrency
        : selectedCodes[0];

    const sourceId: RateSourceId =
      parsed.sourceId === 'ecb' || parsed.sourceId === 'market'
        ? parsed.sourceId
        : defaults.sourceId;

    const theme: ThemeMode =
      parsed.theme === 'dark' || parsed.theme === 'light'
        ? parsed.theme
        : defaults.theme;

    const amountText =
      typeof parsed.amountText === 'string' && parsed.amountText.length <= 40
        ? parsed.amountText
        : defaults.amountText;

    const panelOpen =
      typeof parsed.panelOpen === 'boolean' ? parsed.panelOpen : defaults.panelOpen;

    return {
      selectedCodes,
      activeCurrency,
      amountText,
      sourceId,
      theme,
      panelOpen,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors
  }
}

export function loadCachedRates(sourceId: RateSourceId): RateSnapshot | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${CACHE_KEY_PREFIX}${sourceId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RateSnapshot;
    if (!parsed || typeof parsed.rates !== 'object' || !parsed.rates.USD) {
      return null;
    }
    return { ...parsed, isCached: true };
  } catch {
    return null;
  }
}

export function saveCachedRates(snapshot: RateSnapshot): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      `${CACHE_KEY_PREFIX}${snapshot.sourceId}`,
      JSON.stringify(snapshot)
    );
  } catch {
    // Ignore quota errors
  }
}
