# FXFlow Implementation Plan

> **For agentic workers:** Implementing sequentially with TDD, incremental verification, and real browser checks before GitHub Pages deployment.

**Goal:** Build and deploy a desktop-first multi-currency real-time exchange rate converter (`FXFlow`) with high-accuracy multi-source rates, minimal refined UI, silky Framer Motion animations, and automated GitHub Pages hosting at `https://tbymxy.github.io/fx-converter/`.

**Architecture:** Pure static React + TypeScript + Vite SPA. A framework-agnostic `src/lib/` layer handles safe arithmetic parsing, zero-drift rate conversion, multi-source rate fetching with fallback/merging, and local persistence. A clean React + Framer Motion UI renders stacked reorderable currency cards paired with a collapsible searchable currency directory.

**Tech Stack:** Vite 6, React 19, TypeScript, Framer Motion, Lucide React, `country-flag-icons`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-fx-converter-design.md`

## Global Constraints
- Default 9 currencies match reference screenshot order: `CNY`, `USD`, `GBP`, `EUR`, `JPY`, `AUD`, `CAD`, `HKD`, `SGD`.
- All math computed directly from canonical USD-normalized full-precision rates (`amount * (rate[target] / rate[base])`) with zero intermediate rounding.
- No `eval` / `new Function` in expression evaluation.
- Pure static deployment compatible with GitHub Pages subpath `/fx-converter/`.
- Crisp SVG flags (no OS emoji flags) and `tabular-nums` alignment on all numbers.

## Review Focus
1. **Expression edge cases:** Empty input, trailing operator (`100+`), division by zero (`10/0`), pasted symbols/commas (`$1,234.50`), very large numbers — must degrade gracefully without `NaN`/`Infinity` leaking into rows.
2. **Partial source coverage:** Frankfurter (ECB) omits some fiat currencies (e.g., TWD, SAR, AED, VND) — rate engine must merge missing currencies from secondary source and report transparency cleanly.
3. **All remote APIs failing / offline:** Must fall back to `localStorage` cached rates (or bundled emergency snapshot if first visit offline) with clear offline/cached badge.
4. **Active row editing stability:** While typing `0.`, `100+`, or `1.00`, active input must preserve exact user text without cursor jumps or premature reformatting.
5. **Subpath deployment on GitHub Pages:** Vite `base` must be `/fx-converter/` so assets and favicon load cleanly on `https://tbymxy.github.io/fx-converter/`.

---

### Task 1: Project Scaffolding & Tooling
**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `.github/workflows/deploy.yml`
- Verify: `npm.cmd install` and `npm.cmd run test` boot cleanly.

### Task 2: Currency Directory & Precision Math Engine (TDD)
**Files:**
- Create: `src/data/currencies.ts`, `src/lib/math.ts`, `tests/math.test.ts`
- Interfaces: `CurrencyMeta`, `CURRENCIES`, `DEFAULT_CURRENCY_CODES`, `evaluateExpression(input)`, `convertAmount(amount, fromCode, toCode, rates)`, `getRelativeRate(baseCode, targetCode, rates)`, `formatConvertedAmount(value, currencyCode)`, `formatRate(rate)`
- Verify: `npm.cmd run test` passes all expression, precision, formatting, and edge-case tests.

### Task 3: Multi-Source Exchange Rate Engine & Storage (TDD)
**Files:**
- Create: `src/lib/rates.ts`, `src/lib/storage.ts`, `tests/rates.test.ts`
- Interfaces: `RateSourceId` (`'market' | 'ecb'`), `RateSnapshot`, `fetchRates(sourceId, fetchImpl?)`, `loadPreferences()`, `savePreferences()`, `loadCachedRates()`, `saveCachedRates()`
- Verify: `npm.cmd run test` passes primary, partial merge, fallback chain, and offline cache tests.

### Task 4: Desktop UI, Crisp SVG Flags & Silky Framer Motion Interactions
**Files:**
- Create: `src/styles/index.css`, `src/components/FlagIcon.tsx`, `src/components/HeaderBar.tsx`, `src/components/CurrencyRow.tsx`, `src/components/CurrencyPanel.tsx`, `src/App.tsx`, `src/main.tsx`
- Verify: `npm.cmd run typecheck` and `npm.cmd run build` succeed cleanly with zero warnings/errors.

### Task 5: Live Browser Visual & Functional Verification
- Start local Vite dev/preview server and inspect in real browser (desktop layout, active row editing, expression input, live rates, source switch, drag/add/remove, dark mode, copy feedback, zero console errors).

### Task 6: GitHub Repository, Push & GitHub Pages Deployment
- Create public repo `tbymxy/fx-converter` via `gh`, push `main`, enable GitHub Pages via GitHub Actions, wait for workflow deployment success, and verify the live `https://tbymxy.github.io/fx-converter/` URL.
