import { useMemo, type RefObject } from 'react';
import { motion } from 'framer-motion';
import { Check, Plus, RotateCcw, Search, X } from 'lucide-react';
import { CURRENCIES } from '../data/currencies';
import { FlagIcon } from './FlagIcon';

interface CurrencyPanelProps {
  selectedCodes: string[];
  searchQuery: string;
  searchInputRef: RefObject<HTMLInputElement | null>;
  onSearchChange: (q: string) => void;
  onToggleCurrency: (code: string) => void;
  onResetDefaults: () => void;
}

export function CurrencyPanel({
  selectedCodes,
  searchQuery,
  searchInputRef,
  onSearchChange,
  onToggleCurrency,
  onResetDefaults,
}: CurrencyPanelProps) {
  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.englishName.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <motion.aside
      className="currency-panel"
      aria-label="币种管理"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="panel-header">
        <div>
          <h2 className="panel-title">币种管理</h2>
          <p className="panel-subtitle">
            已选 {selectedCodes.length} / {CURRENCIES.length} 种常用货币
          </p>
        </div>
        <button
          type="button"
          className="panel-reset-btn"
          onClick={onResetDefaults}
          title="恢复默认 9 种主流货币"
        >
          <RotateCcw size={13} />
          <span>恢复默认</span>
        </button>
      </div>

      <div className="panel-search-wrap">
        <Search size={14} className="panel-search-icon" />
        <input
          ref={searchInputRef}
          type="text"
          className="panel-search-input"
          placeholder="搜索币种、代码或拼音 (/)"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className="panel-search-clear"
            onClick={() => onSearchChange('')}
            aria-label="清除搜索"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="panel-list" role="list">
        {filtered.length === 0 ? (
          <div className="panel-empty">未找到匹配的货币</div>
        ) : (
          filtered.map((currency) => {
            const isSelected = selectedSet.has(currency.code);
            const disableRemove = isSelected && selectedCodes.length <= 2;

            return (
              <button
                key={currency.code}
                type="button"
                role="listitem"
                disabled={disableRemove}
                className={`panel-item ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onToggleCurrency(currency.code)}
                title={
                  disableRemove
                    ? '至少保留两种货币'
                    : isSelected
                      ? `移除 ${currency.name}`
                      : `添加 ${currency.name}`
                }
              >
                <FlagIcon
                  flagCode={currency.flagCode}
                  title={currency.englishName}
                  size="sm"
                />
                <div className="panel-item-text">
                  <span className="panel-item-name">{currency.name}</span>
                  <span className="panel-item-code">{currency.code}</span>
                </div>
                <span
                  className={`panel-item-badge ${isSelected ? 'is-selected' : ''}`}
                >
                  {isSelected ? <Check size={13} strokeWidth={2.5} /> : <Plus size={13} />}
                </span>
              </button>
            );
          })
        )}
      </div>
    </motion.aside>
  );
}
