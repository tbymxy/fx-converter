import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  Moon,
  PanelRight,
  RefreshCw,
  Sun,
} from 'lucide-react';
import {
  RATE_SOURCE_META,
  type RateSnapshot,
  type RateSourceId,
} from '../lib/rates';
import type { ThemeMode } from '../lib/storage';

interface HeaderBarProps {
  sourceId: RateSourceId;
  snapshot: RateSnapshot | null;
  isLoading: boolean;
  errorMessage: string | null;
  theme: ThemeMode;
  panelOpen: boolean;
  onSelectSource: (source: RateSourceId) => void;
  onRefresh: () => void;
  onToggleTheme: () => void;
  onTogglePanel: () => void;
}

function formatUpdatedTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function HeaderBar({
  sourceId,
  snapshot,
  isLoading,
  errorMessage,
  theme,
  panelOpen,
  onSelectSource,
  onRefresh,
  onToggleTheme,
  onTogglePanel,
}: HeaderBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }
  }, [menuOpen]);

  const statusTone = errorMessage
    ? 'error'
    : snapshot?.isCached || snapshot?.isFallback
      ? 'warn'
      : 'live';

  const statusSummary = (() => {
    if (isLoading && !snapshot) return '正在获取实时汇率…';
    if (!snapshot) return '等待汇率连接';
    const meta = RATE_SOURCE_META[snapshot.sourceId];
    if (snapshot.isCached && snapshot.isFallback) {
      return '离线参考汇率';
    }
    if (snapshot.isCached) {
      return `${meta.shortLabel} · 本地缓存`;
    }
    if (snapshot.sourceId === 'ecb' && snapshot.rateDate) {
      return `${meta.shortLabel} · ${snapshot.rateDate}`;
    }
    return `${meta.shortLabel} · ${formatUpdatedTime(snapshot.updatedAt)} 更新`;
  })();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <ArrowLeftRight size={17} strokeWidth={2.3} />
          </span>
          <div className="brand-text">
            <span className="brand-title">FXFlow</span>
            <span className="brand-subtitle">实时汇率换算</span>
          </div>
        </div>

        <div className="topbar-controls">
          <div className="source-dropdown" ref={menuRef}>
            <button
              type="button"
              className={`status-pill status-pill--${statusTone}`}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              title="切换汇率数据源"
            >
              <span className={`status-dot status-dot--${statusTone}`} />
              <span className="status-label">{statusSummary}</span>
              <ChevronDown
                size={14}
                className={`status-chevron ${menuOpen ? 'is-open' : ''}`}
              />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  className="source-menu"
                  role="menu"
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="source-menu-header">汇率数据源</div>
                  {(['market', 'ecb'] as RateSourceId[]).map((id) => {
                    const meta = RATE_SOURCE_META[id];
                    const selected = sourceId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selected}
                        className={`source-option ${selected ? 'is-selected' : ''}`}
                        onClick={() => {
                          onSelectSource(id);
                          setMenuOpen(false);
                        }}
                      >
                        <div className="source-option-copy">
                          <span className="source-option-title">{meta.label}</span>
                          <span className="source-option-desc">
                            {meta.description}
                          </span>
                        </div>
                        {selected && (
                          <Check size={16} className="source-option-check" />
                        )}
                      </button>
                    );
                  })}

                  {snapshot && (
                    <div className="source-menu-footer">
                      <span>当前提供方：{snapshot.providerName}</span>
                      <span>
                        更新时间：{formatUpdatedTime(snapshot.updatedAt)}
                      </span>
                      {snapshot.supplementedCodes.length > 0 && (
                        <span className="source-menu-note">
                          含 {snapshot.supplementedCodes.length} 种非央行覆盖币种由辅助市场源补齐
                        </span>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onRefresh}
            disabled={isLoading}
            title="立即刷新汇率 (Alt+R)"
            aria-label="刷新汇率"
          >
            <RefreshCw
              size={16}
              className={isLoading ? 'spin-animation' : ''}
            />
          </button>

          <button
            type="button"
            className={`icon-btn ${panelOpen ? 'is-active' : ''}`}
            onClick={onTogglePanel}
            title={panelOpen ? '收起币种管理栏' : '展开币种管理栏'}
            aria-label="切换币种管理栏"
            aria-pressed={panelOpen}
          >
            <PanelRight size={16} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title={theme === 'light' ? '切换深色主题' : '切换浅色主题'}
            aria-label="切换主题"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
