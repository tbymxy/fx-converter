# FXFlow — Multi-Currency Real-Time Converter Design

**Date:** 2026-12-29
**Status:** Approved
**Target Project Path:** `C:\Users\tbymx\.gemini\antigravity\scratch\fx-converter`
**Target Deployment:** GitHub Repository `tbymxy/fx-converter` -> GitHub Pages (`https://tbymxy.github.io/fx-converter/`)

## 1. Intent & Priorities
Build a desktop-first, multi-currency live exchange rate converter inspired by clean stacked currency-row cards (flags, Chinese name + ISO code, relative exchange rate in blue, symbol + instant editable input).

User's top priorities:
1. **Exchange rate accuracy & freshness** — transparent source, exact timestamps, full-precision math with zero chained rounding drift.
2. **Minimal, neat, refined UI & silky-smooth micro-interactions** — clean card rhythm, crisp SVG flags, tabular numerals, smooth spring/layout motion.

## 2. Approaches Considered
- **Vite + React + TypeScript + Framer Motion (Selected):** Enables silky Framer Motion `layout` spring animations for reordering/adding/removing currencies, strict TypeScript + Vitest verification for math/API fallbacks, and clean static build for GitHub Pages via GitHub Actions.
- **Zero-build Vanilla HTML/JS (Rejected):** Harder to polish spring layout animations, drag-to-reorder physics, and component/state testability.
- **Backend Proxy / Serverless Worker (Rejected):** Unnecessary operational overhead beyond pure GitHub Pages hosting; public CORS endpoints provide both live market and official central bank rates.

## 3. Core Architecture

### 3.1 Multi-Source Exchange Rate Engine
- **Sources (user-selectable via header pill):**
  - `market` (**市场实时价**, default): `https://api.coinbase.com/v2/exchange-rates?currency=USD` — near-real-time intraday market rates; supplements any missing fiat currency from fallback sources.
  - `ecb` (**央行参考价**): `https://api.frankfurter.dev/v1/latest?base=USD` — official ECB/central bank reference rates.
- **Automatic Fallback Chain:**
  1. Primary selected provider (`coinbase` or `frankfurter`)
  2. Secondary live CORS provider (`https://open.er-api.com/v6/latest/USD`)
  3. CDN fallback (`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json`)
  4. Persisted `localStorage` cache (clearly labeled as cached/offline when offline)
- **Precision & Math:**
  - All rates normalized as `1 USD = rate[CODE]`.
  - Direct conversion: `targetAmount = baseAmount * (rates[target] / rates[base])`, rounded only at display time.
  - Relative rate column matches reference screenshot semantics: for each non-active row `target`, display `1 target = (rates[base] / rates[target]) base` (e.g., when CNY is active, USD row displays `汇率: 7.2415` and input displays `0.1381`). Hover tooltip shows full 6-decimal bidirectional rates (`1 USD = X CNY` and `1 CNY = Y USD`).
  - Safe expression evaluation (`+`, `-`, `*`, `/`, parentheses, commas/currency symbols stripped) without `eval` or `Function`.

### 3.2 Desktop UI & Micro-Interactions
- **Visual System:** Refined light theme (crisp white elevated cards on `#F5F7FA` canvas, `#2563EB` precision accent, hairline borders `#E6EAF0`) + optional dark theme toggle persisted in `localStorage`.
- **Layout:**
  - Compact top bar: brand mark (`汇算 · FXFlow`), source selector & live status pill (green pulse dot + source name + exact updated HH:mm:ss), manual refresh button (with spin animation), panel toggle, theme toggle.
  - Main desktop two-column layout:
    - **Left (primary):** Stacked currency rows (default 9 matching screenshot: CNY, USD, GBP, EUR, JPY, AUD, CAD, HKD, SGD). Clicking or focusing any row promotes it as the active base currency (with smooth accent border, animated active indicator pill, and expanding blue input underline). Supports drag-and-drop reordering (`framer-motion` `Reorder`), pin-to-top button, quick copy button with toast/check feedback, and quick remove on hover.
    - **Right (collapsible manager panel):** Searchable directory of 36+ major global fiat currencies with Chinese names, English/ISO codes, flags, and toggle checkboxes; quick reset-to-default action.
- **Typography & Assets:**
  - Crisp inline SVG flags (clean 3:2 rounded rectangles with subtle inner border — zero broken emojis on Windows!).
  - `font-variant-numeric: tabular-nums` on all numeric inputs and rates.

### 3.3 Persistence & Shortcuts
- Persists selected currency list, order, active currency, amount, selected source, theme, and rate cache in `localStorage`.
- Keyboard shortcuts: `/` focuses currency search, `Escape` clears search/blur, `Alt+R` refreshes rates.

## 4. Deployment & Verification
- Unit tests via Vitest covering expression parser, precision conversion, relative rate formatting, and multi-source fallback behavior.
- Visual & interactive verification in local browser against live dev/preview server.
- GitHub repo `tbymxy/fx-converter` + `.github/workflows/deploy.yml` deploying `dist/` to GitHub Pages with Vite `base: '/fx-converter/'`.
