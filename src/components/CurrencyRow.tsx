import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  Reorder,
  motion,
  useDragControls,
} from 'framer-motion';
import { ArrowUpToLine, Check, Copy, GripVertical, X } from 'lucide-react';
import type { CurrencyMeta } from '../data/currencies';
import {
  formatConvertedAmount,
  formatRate,
  isArithmeticExpression,
} from '../lib/math';
import { FlagIcon } from './FlagIcon';

interface CurrencyRowProps {
  currency: CurrencyMeta;
  activeCurrency: CurrencyMeta;
  isActive: boolean;
  isFirst: boolean;
  canRemove: boolean;
  displayValue: string;
  evaluatedActiveNumber: number | null;
  rawConvertedValue: number | null;
  relativeRate: number | null;
  inverseRate: number | null;
  isSupplemented: boolean;
  shouldFocus: boolean;
  onActivate: (code: string, initialValue: string) => void;
  onInputChange: (value: string) => void;
  onInputCommit: () => void;
  onFocusHandled: () => void;
  onPinTop: (code: string) => void;
  onCopy: (code: string, value: string) => void;
  onRemove: (code: string) => void;
}

export function CurrencyRow({
  currency,
  activeCurrency,
  isActive,
  isFirst,
  canRemove,
  displayValue,
  evaluatedActiveNumber,
  rawConvertedValue,
  relativeRate,
  inverseRate,
  isSupplemented,
  shouldFocus,
  onActivate,
  onInputChange,
  onInputCommit,
  onFocusHandled,
  onPinTop,
  onCopy,
  onRemove,
}: CurrencyRowProps) {
  const dragControls = useDragControls();
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [showRateTooltip, setShowRateTooltip] = useState(false);

  useEffect(() => {
    if (isActive && shouldFocus && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
      onFocusHandled();
    }
  }, [isActive, shouldFocus, onFocusHandled]);

  const handleRowClick = () => {
    if (isActive) {
      inputRef.current?.focus();
      return;
    }
    const seedValue =
      rawConvertedValue !== null
        ? formatConvertedAmount(rawConvertedValue, { useGrouping: false })
        : '1';
    onActivate(currency.code, seedValue);
  };

  const handleCopyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const copyVal = isActive
      ? evaluatedActiveNumber !== null
        ? formatConvertedAmount(evaluatedActiveNumber, { useGrouping: false })
        : displayValue
      : rawConvertedValue !== null
        ? formatConvertedAmount(rawConvertedValue, { useGrouping: false })
        : '';
    if (!copyVal) return;
    onCopy(currency.code, copyVal);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const showExpressionPreview =
    isActive &&
    isArithmeticExpression(displayValue) &&
    evaluatedActiveNumber !== null;

  return (
    <Reorder.Item
      value={currency.code}
      dragListener={false}
      dragControls={dragControls}
      layout="position"
      initial={{ opacity: 0, y: 8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }}
      transition={{
        layout: { type: 'spring', stiffness: 460, damping: 36 },
        opacity: { duration: 0.18 },
      }}
      whileDrag={{
        scale: 1.015,
        zIndex: 30,
        boxShadow: '0 14px 32px -10px rgba(15, 23, 42, 0.18)',
      }}
      className={`currency-card ${isActive ? 'is-active' : ''}`}
      onClick={handleRowClick}
      data-currency={currency.code}
    >
      {isActive && (
        <motion.span
          layoutId="active-currency-indicator"
          className="active-indicator-bar"
          transition={{ type: 'spring', stiffness: 520, damping: 38 }}
        />
      )}

      <button
        type="button"
        className="drag-handle"
        aria-label={`拖拽调整 ${currency.name} 顺序`}
        title="拖拽排序"
        onPointerDown={(e) => {
          e.stopPropagation();
          dragControls.start(e);
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical size={16} />
      </button>

      <div className="currency-identity">
        <FlagIcon flagCode={currency.flagCode} title={currency.englishName} />
        <div className="currency-names">
          <span className="currency-zh">{currency.name}</span>
          <span className="currency-code">{currency.code}</span>
        </div>
      </div>

      <div className="currency-rate-col">
        {isActive ? (
          showExpressionPreview ? (
            <motion.span
              key="expr-badge"
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              className="expr-preview-pill"
            >
              = {formatConvertedAmount(evaluatedActiveNumber!, { useGrouping: true })}
            </motion.span>
          ) : (
            <span className="base-pill">基准货币</span>
          )
        ) : relativeRate !== null ? (
          <div
            className="rate-badge-wrap"
            onMouseEnter={() => setShowRateTooltip(true)}
            onMouseLeave={() => setShowRateTooltip(false)}
            onClick={(e) => e.stopPropagation()}
          >
            <span className="rate-display">
              <span className="rate-prefix">汇率:</span>
              <span className="rate-number">{formatRate(relativeRate)}</span>
            </span>

            <AnimatePresence>
              {showRateTooltip && inverseRate !== null && (
                <motion.div
                  className="rate-tooltip"
                  initial={{ opacity: 0, y: 4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 2, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                >
                  <div className="rate-tooltip-row">
                    <span>1 {currency.code}</span>
                    <span>=</span>
                    <strong>
                      {formatRate(relativeRate, 6)} {activeCurrency.code}
                    </strong>
                  </div>
                  <div className="rate-tooltip-row">
                    <span>1 {activeCurrency.code}</span>
                    <span>=</span>
                    <strong>
                      {formatRate(inverseRate, 6)} {currency.code}
                    </strong>
                  </div>
                  {isSupplemented && (
                    <div className="rate-tooltip-note">
                      该币种由辅助市场数据源补齐
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <span className="rate-placeholder">—</span>
        )}
      </div>

      <div className="currency-input-col">
        <span className="currency-symbol" aria-hidden="true">
          {currency.symbol}
        </span>
        <div className={`input-underline-wrap ${isActive ? 'is-active' : ''}`}>
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            spellCheck={false}
            autoComplete="off"
            className="amount-input"
            aria-label={`${currency.name} (${currency.code}) 金额`}
            value={displayValue}
            placeholder="0"
            onFocus={() => {
              if (!isActive) {
                const seedValue =
                  rawConvertedValue !== null
                    ? formatConvertedAmount(rawConvertedValue, {
                        useGrouping: false,
                      })
                    : '1';
                onActivate(currency.code, seedValue);
              }
            }}
            onChange={(e) => {
              if (isActive) {
                onInputChange(e.target.value);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onInputCommit();
              } else if (e.key === 'Escape') {
                inputRef.current?.blur();
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (!isActive) {
                handleRowClick();
              }
            }}
          />
          <span className="input-underline-track" />
          <span className="input-underline-fill" />
        </div>
      </div>

      <div
        className="row-actions"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={`row-action-btn ${copied ? 'is-copied' : ''}`}
          onClick={handleCopyClick}
          title="复制金额"
          aria-label={`复制 ${currency.name} 金额`}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>

        {!isFirst && (
          <button
            type="button"
            className="row-action-btn"
            onClick={() => onPinTop(currency.code)}
            title="置顶该币种"
            aria-label={`置顶 ${currency.name}`}
          >
            <ArrowUpToLine size={14} />
          </button>
        )}

        {canRemove && (
          <button
            type="button"
            className="row-action-btn row-action-btn--danger"
            onClick={() => onRemove(currency.code)}
            title="从列表移除"
            aria-label={`移除 ${currency.name}`}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </Reorder.Item>
  );
}
