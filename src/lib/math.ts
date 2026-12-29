/**
 * Safe recursive-descent arithmetic expression evaluator (no eval / Function).
 * Supports +, -, *, /, parentheses, unary +/-, full-width operators, commas,
 * and pasted currency symbols.
 */
export function evaluateExpression(raw: string): number | null {
  if (!raw) return null;

  const normalized = raw
    .replace(/,/g, '')
    .replace(/＋/g, '+')
    .replace(/[－−]/g, '-')
    .replace(/[×xX]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/[$¥£€₩฿₹₽₺₱₫₪]/g, '')
    .replace(/\s+/g, '');

  if (!normalized) return null;
  if (!/^[0-9.+\-*/()]+$/.test(normalized)) return null;

  let index = 0;

  function peek(): string | undefined {
    return normalized[index];
  }

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;

    while (peek() === '+' || peek() === '-') {
      const op = normalized[index++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;

    while (peek() === '*' || peek() === '/') {
      const op = normalized[index++];
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor(): number | null {
    const ch = peek();
    if (ch === '+') {
      index++;
      return parseFactor();
    }
    if (ch === '-') {
      index++;
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (ch === '(') {
      index++;
      const val = parseExpression();
      if (val === null || peek() !== ')') return null;
      index++;
      return val;
    }
    return parseNumber();
  }

  function parseNumber(): number | null {
    const start = index;
    let sawDigit = false;
    let sawDot = false;

    while (index < normalized.length) {
      const ch = normalized[index];
      if (ch >= '0' && ch <= '9') {
        sawDigit = true;
        index++;
      } else if (ch === '.' && !sawDot) {
        sawDot = true;
        index++;
      } else {
        break;
      }
    }

    if (!sawDigit) return null;
    const num = Number(normalized.slice(start, index));
    return Number.isFinite(num) ? num : null;
  }

  const result = parseExpression();
  if (result === null || index !== normalized.length || !Number.isFinite(result)) {
    return null;
  }
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Checks whether the input string contains an arithmetic expression (not just a plain number).
 */
export function isArithmeticExpression(raw: string): boolean {
  const cleaned = raw.replace(/,/g, '').replace(/\s+/g, '');
  return /[+\-*/×÷()]/.test(cleaned.replace(/^[+-]/, ''));
}

/**
 * Converts `amount` directly from `fromCode` to `toCode` using full-precision USD-based rates.
 * Zero intermediate rounding avoids chained rounding drift.
 */
export function convertAmount(
  amount: number,
  fromCode: string,
  toCode: string,
  rates: Record<string, number>
): number | null {
  if (!Number.isFinite(amount)) return null;
  if (fromCode === toCode) return amount;

  const fromRate = rates[fromCode];
  const toRate = rates[toCode];
  if (
    typeof fromRate !== 'number' ||
    typeof toRate !== 'number' ||
    !Number.isFinite(fromRate) ||
    !Number.isFinite(toRate) ||
    fromRate <= 0 ||
    toRate <= 0
  ) {
    return null;
  }

  const result = amount * (toRate / fromRate);
  return Number.isFinite(result) ? result : null;
}

/**
 * Relative rate displayed on each non-active row:
 * 1 targetCurrency = X activeBaseCurrency.
 * Example: When CNY is active and USD is the target row, returns ~7.24 (1 USD = 7.24 CNY).
 */
export function getRelativeRate(
  baseCode: string,
  targetCode: string,
  rates: Record<string, number>
): number | null {
  return convertAmount(1, targetCode, baseCode, rates);
}

/**
 * Inverse rate: 1 activeBaseCurrency = Y targetCurrency.
 */
export function getInverseRate(
  baseCode: string,
  targetCode: string,
  rates: Record<string, number>
): number | null {
  return convertAmount(1, baseCode, targetCode, rates);
}

function trimTrailingZeros(fixed: string): string {
  if (!fixed.includes('.')) return fixed;
  return fixed.replace(/\.?0+$/, '');
}

/**
 * Formats an exchange rate cleanly (e.g., 6.6802, 0.0411, 5.136, 0.000281).
 */
export function formatRate(rate: number, precision?: number): string {
  if (!Number.isFinite(rate) || rate === 0) return '0';
  const abs = Math.abs(rate);
  let decimals = precision;
  if (decimals === undefined) {
    if (abs >= 100) decimals = 2;
    else if (abs >= 1) decimals = 4;
    else if (abs >= 0.01) decimals = 4;
    else if (abs >= 0.0001) decimals = 6;
    else decimals = 8;
  }
  return trimTrailingZeros(rate.toFixed(decimals));
}

/**
 * Formats a converted currency amount for display with smart precision and optional thousands grouping.
 */
export function formatConvertedAmount(
  value: number,
  options: { useGrouping?: boolean } = {}
): string {
  if (!Number.isFinite(value)) return '';
  if (value === 0) return '0';

  const abs = Math.abs(value);
  let maxDecimals: number;
  if (abs >= 10000) maxDecimals = 2;
  else if (abs >= 1000) maxDecimals = 2;
  else if (abs >= 0.01) maxDecimals = 3;
  else if (abs >= 0.0001) maxDecimals = 5;
  else maxDecimals = 6;

  const fixed = trimTrailingZeros(value.toFixed(maxDecimals));
  if (!options.useGrouping) return fixed;

  const [intPart, decPart] = fixed.split('.');
  const groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${groupedInt}.${decPart}` : groupedInt;
}
