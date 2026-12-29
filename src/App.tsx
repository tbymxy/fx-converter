import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, Reorder, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import {
  CURRENCY_MAP,
  DEFAULT_CURRENCY_CODES,
} from './data/currencies';
import {
  convertAmount,
  evaluateExpression,
  formatConvertedAmount,
  getInverseRate,
  getRelativeRate,
} from './lib/math';
import {
  EMERGENCY_FALLBACK_RATES,
  fetchRates,
  type RateSnapshot,
  type RateSourceId,
} from './lib/rates';
import {
  loadCachedRates,
  loadPreferences,
  saveCachedRates,
  savePreferences,
  type UserPreferences,
} from './lib/storage';
import { CurrencyPanel } from './components/CurrencyPanel';
import { CurrencyRow } from './components/CurrencyRow';
import { HeaderBar } from './components/HeaderBar';

const QUICK_AMOUNTS = ['1', '100', '1000', '10000'];
const MARKET_AUTO_REFRESH_MS = 60_000;

export function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [snapshot, setSnapshot] = useState<RateSnapshot | null>(() => {
    const cached = loadCachedRates(loadPreferences().sourceId);
    return cached;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [focusTarget, setFocusTarget] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 1800);
  }, []);

  // Sync theme attribute on root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
  }, [prefs.theme]);

  // Persist user preferences
  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  const loadLatestRates = useCallback(
    async (source: RateSourceId, silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }
      setErrorMessage(null);

      try {
        const fresh = await fetchRates(source);
        setSnapshot(fresh);
        saveCachedRates(fresh);
      } catch {
        const cached = loadCachedRates(source);
        if (cached) {
          setSnapshot(cached);
          setErrorMessage('暂时无法连接实时汇率接口，当前展示上次缓存汇率');
        } else {
          setSnapshot({
            rates: EMERGENCY_FALLBACK_RATES,
            sourceId: source,
            providerName: '离线内置参考汇率',
            updatedAt: Date.now(),
            isFallback: true,
            isCached: true,
            supplementedCodes: [],
          });
          setErrorMessage('网络连接异常，当前使用离线参考汇率');
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Fetch rates on initial load & source switch
  useEffect(() => {
    const cached = loadCachedRates(prefs.sourceId);
    if (cached) {
      setSnapshot(cached);
    }
    void loadLatestRates(prefs.sourceId);
  }, [prefs.sourceId, loadLatestRates]);

  // Periodic background refresh for live market mode
  useEffect(() => {
    if (prefs.sourceId !== 'market') return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadLatestRates('market', true);
      }
    }, MARKET_AUTO_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [prefs.sourceId, loadLatestRates]);

  // Keyboard shortcuts: '/' focuses currency search, Alt+R refreshes rates
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === '/' && !isEditing) {
        e.preventDefault();
        setPrefs((p) => (p.panelOpen ? p : { ...p, panelOpen: true }));
        window.setTimeout(() => searchInputRef.current?.focus(), 60);
      } else if (e.altKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        void loadLatestRates(prefs.sourceId);
        showToast('正在刷新最新汇率…');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prefs.sourceId, loadLatestRates, showToast]);

  const activeRates = snapshot?.rates ?? EMERGENCY_FALLBACK_RATES;
  const activeCurrencyMeta =
    CURRENCY_MAP[prefs.activeCurrency] ?? CURRENCY_MAP.CNY;

  const evaluatedActiveNumber = useMemo(
    () => evaluateExpression(prefs.amountText),
    [prefs.amountText]
  );

  const supplementedSet = useMemo(
    () => new Set(snapshot?.supplementedCodes ?? []),
    [snapshot?.supplementedCodes]
  );

  const handleActivateRow = useCallback((code: string, initialValue: string) => {
    setPrefs((prev) => ({
      ...prev,
      activeCurrency: code,
      amountText: initialValue,
    }));
    setFocusTarget(code);
  }, []);

  const handleInputChange = useCallback((value: string) => {
    setPrefs((prev) => ({ ...prev, amountText: value }));
  }, []);

  const handleInputCommit = useCallback(() => {
    setPrefs((prev) => {
      const evaluated = evaluateExpression(prev.amountText);
      if (evaluated === null) return prev;
      return {
        ...prev,
        amountText: formatConvertedAmount(evaluated, { useGrouping: false }),
      };
    });
  }, []);

  const handleReorder = useCallback((newOrder: string[]) => {
    setPrefs((prev) => ({ ...prev, selectedCodes: newOrder }));
  }, []);

  const handlePinTop = useCallback((code: string) => {
    setPrefs((prev) => {
      const rest = prev.selectedCodes.filter((c) => c !== code);
      return { ...prev, selectedCodes: [code, ...rest] };
    });
  }, []);

  const handleToggleCurrency = useCallback((code: string) => {
    setPrefs((prev) => {
      const exists = prev.selectedCodes.includes(code);
      if (exists) {
        if (prev.selectedCodes.length <= 2) return prev;
        const nextCodes = prev.selectedCodes.filter((c) => c !== code);
        const nextActive =
          prev.activeCurrency === code ? nextCodes[0] : prev.activeCurrency;
        return {
          ...prev,
          selectedCodes: nextCodes,
          activeCurrency: nextActive,
        };
      }
      return {
        ...prev,
        selectedCodes: [...prev.selectedCodes, code],
      };
    });
  }, []);

  const handleRemoveCurrency = useCallback(
    (code: string) => {
      handleToggleCurrency(code);
    },
    [handleToggleCurrency]
  );

  const handleResetDefaults = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      selectedCodes: [...DEFAULT_CURRENCY_CODES],
      activeCurrency: DEFAULT_CURRENCY_CODES.includes(prev.activeCurrency)
        ? prev.activeCurrency
        : 'CNY',
    }));
    showToast('已恢复默认 9 种主流货币');
  }, [showToast]);

  const handleCopy = useCallback(
    async (code: string, value: string) => {
      try {
        await navigator.clipboard.writeText(value);
        const name = CURRENCY_MAP[code]?.name ?? code;
        showToast(`已复制 ${name}：${value}`);
      } catch {
        showToast(`结果：${value}`);
      }
    },
    [showToast]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <HeaderBar
          sourceId={prefs.sourceId}
          snapshot={snapshot}
          isLoading={isLoading}
          errorMessage={errorMessage}
          theme={prefs.theme}
          panelOpen={prefs.panelOpen}
          onSelectSource={(sourceId) =>
            setPrefs((prev) => ({ ...prev, sourceId }))
          }
          onRefresh={() => {
            void loadLatestRates(prefs.sourceId);
            showToast('已刷新最新汇率');
          }}
          onToggleTheme={() =>
            setPrefs((prev) => ({
              ...prev,
              theme: prev.theme === 'light' ? 'dark' : 'light',
            }))
          }
          onTogglePanel={() =>
            setPrefs((prev) => ({ ...prev, panelOpen: !prev.panelOpen }))
          }
        />

        <main
          className={`workspace ${prefs.panelOpen ? '' : 'is-panel-closed'}`}
        >
          <section className="converter-stage" aria-label="多币种汇率换算列表">
            {errorMessage && (
              <div className="error-banner" role="status">
                <span>{errorMessage}</span>
                <button
                  type="button"
                  className="error-retry-btn"
                  onClick={() => void loadLatestRates(prefs.sourceId)}
                >
                  重试
                </button>
              </div>
            )}

            <div className="stage-toolbar">
              <div className="quick-amounts">
                <span className="quick-label">快捷金额</span>
                {QUICK_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`quick-chip ${
                      prefs.amountText.replace(/,/g, '') === preset
                        ? 'is-active'
                        : ''
                    }`}
                    onClick={() =>
                      setPrefs((prev) => ({ ...prev, amountText: preset }))
                    }
                  >
                    {Number(preset).toLocaleString('en-US')}
                  </button>
                ))}
              </div>
              <span className="stage-hint">
                支持算式（如 199*0.85）· 悬停汇率查看 6 位精度
              </span>
            </div>

            <Reorder.Group
              axis="y"
              values={prefs.selectedCodes}
              onReorder={handleReorder}
              className="currency-list"
            >
              <AnimatePresence initial={false}>
                {prefs.selectedCodes.map((code, index) => {
                  const currency = CURRENCY_MAP[code];
                  if (!currency) return null;

                  const isActive = code === prefs.activeCurrency;
                  const rawConverted =
                    evaluatedActiveNumber !== null
                      ? convertAmount(
                          evaluatedActiveNumber,
                          prefs.activeCurrency,
                          code,
                          activeRates
                        )
                      : null;

                  const displayValue = isActive
                    ? prefs.amountText
                    : rawConverted !== null
                      ? formatConvertedAmount(rawConverted, {
                          useGrouping: true,
                        })
                      : '';

                  const relativeRate = isActive
                    ? null
                    : getRelativeRate(prefs.activeCurrency, code, activeRates);
                  const inverseRate = isActive
                    ? null
                    : getInverseRate(prefs.activeCurrency, code, activeRates);

                  return (
                    <CurrencyRow
                      key={code}
                      currency={currency}
                      activeCurrency={activeCurrencyMeta}
                      isActive={isActive}
                      isFirst={index === 0}
                      canRemove={prefs.selectedCodes.length > 2}
                      displayValue={displayValue}
                      evaluatedActiveNumber={evaluatedActiveNumber}
                      rawConvertedValue={rawConverted}
                      relativeRate={relativeRate}
                      inverseRate={inverseRate}
                      isSupplemented={supplementedSet.has(code)}
                      shouldFocus={focusTarget === code}
                      onActivate={handleActivateRow}
                      onInputChange={handleInputChange}
                      onInputCommit={handleInputCommit}
                      onFocusHandled={() => setFocusTarget(null)}
                      onPinTop={handlePinTop}
                      onCopy={handleCopy}
                      onRemove={handleRemoveCurrency}
                    />
                  );
                })}
              </AnimatePresence>
            </Reorder.Group>

            <footer className="stage-footer">
              <span>
                点击任意行即设为基准 · 拖拽左侧手柄自由排序 · 快捷键 / 搜索币种
              </span>
              <span>
                数据来源：{snapshot?.providerName ?? '加载中…'}
              </span>
            </footer>
          </section>

          <AnimatePresence initial={false}>
            {prefs.panelOpen && (
              <CurrencyPanel
                selectedCodes={prefs.selectedCodes}
                searchQuery={searchQuery}
                searchInputRef={searchInputRef}
                onSearchChange={setSearchQuery}
                onToggleCurrency={handleToggleCurrency}
                onResetDefaults={handleResetDefaults}
              />
            )}
          </AnimatePresence>
        </main>

        <div className="toast-container" aria-live="polite">
          <AnimatePresence>
            {toast && (
              <motion.div
                className="toast-pill"
                initial={{ opacity: 0, y: 12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.94 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <Check size={14} />
                <span>{toast}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

export default App;
