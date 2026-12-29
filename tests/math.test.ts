import { describe, expect, it } from 'vitest';
import {
  convertAmount,
  evaluateExpression,
  formatConvertedAmount,
  formatRate,
  getInverseRate,
  getRelativeRate,
  isArithmeticExpression,
} from '../src/lib/math';

describe('evaluateExpression', () => {
  it('parses plain integers, decimals, commas, and currency symbols', () => {
    expect(evaluateExpression('1')).toBe(1);
    expect(evaluateExpression('1,234.56')).toBe(1234.56);
    expect(evaluateExpression('$99.50')).toBe(99.5);
    expect(evaluateExpression('¥ 1000')).toBe(1000);
    expect(evaluateExpression('0')).toBe(0);
    expect(evaluateExpression('.5')).toBe(0.5);
  });

  it('evaluates arithmetic expressions with operator precedence and parentheses', () => {
    expect(evaluateExpression('100+25')).toBe(125);
    expect(evaluateExpression('100 + 25 * 2')).toBe(150);
    expect(evaluateExpression('(100 + 25) * 2')).toBe(250);
    expect(evaluateExpression('299 * 0.85')).toBeCloseTo(254.15, 6);
    expect(evaluateExpression('1000 ÷ 4')).toBe(250);
    expect(evaluateExpression('100 × 2.5')).toBe(250);
    expect(evaluateExpression('-50 + 120')).toBe(70);
  });

  it('returns null safely on empty, incomplete, invalid, or divide-by-zero inputs', () => {
    expect(evaluateExpression('')).toBeNull();
    expect(evaluateExpression('   ')).toBeNull();
    expect(evaluateExpression('100+')).toBeNull();
    expect(evaluateExpression('10/0')).toBeNull();
    expect(evaluateExpression('(100+20')).toBeNull();
    expect(evaluateExpression('abc')).toBeNull();
    expect(evaluateExpression('1.2.3')).toBeNull();
  });

  it('detects arithmetic expressions vs plain numbers', () => {
    expect(isArithmeticExpression('100')).toBe(false);
    expect(isArithmeticExpression('1,234.50')).toBe(false);
    expect(isArithmeticExpression('100+25')).toBe(true);
    expect(isArithmeticExpression('299*0.85')).toBe(true);
  });
});

describe('conversion and relative rates', () => {
  // Matches screenshot ratios approximately (1 USD = 6.6802 CNY, 1 JPY = 0.0411 CNY -> 1 USD = 162.535 JPY)
  const rates = {
    USD: 1,
    CNY: 6.6802,
    GBP: 0.78250887,
    EUR: 0.93682247,
    JPY: 162.53528,
  };

  it('converts directly without chained rounding drift', () => {
    const cnyToUsd = convertAmount(1, 'CNY', 'USD', rates)!;
    expect(cnyToUsd).toBeCloseTo(1 / 6.6802, 10);

    // Converting back recovers exact 1 with floating-point precision
    const backToCny = convertAmount(cnyToUsd, 'USD', 'CNY', rates)!;
    expect(backToCny).toBeCloseTo(1, 10);

    // Same currency returns exact identity
    expect(convertAmount(123.45, 'CNY', 'CNY', rates)).toBe(123.45);
  });

  it('computes relative rate as 1 target = X activeBase (matching reference UI)', () => {
    // Active = CNY, Target = USD -> 1 USD = 6.6802 CNY
    expect(getRelativeRate('CNY', 'USD', rates)).toBeCloseTo(6.6802, 4);
    // Active = CNY, Target = JPY -> 1 JPY = 0.0411 CNY
    expect(getRelativeRate('CNY', 'JPY', rates)).toBeCloseTo(0.0411, 4);
    // Inverse: 1 CNY = 24.3309 JPY
    expect(getInverseRate('CNY', 'JPY', rates)).toBeCloseTo(162.53528 / 6.6802, 4);
  });

  it('handles missing or invalid rates safely', () => {
    expect(convertAmount(100, 'CNY', 'UNKNOWN', rates)).toBeNull();
    expect(convertAmount(NaN, 'CNY', 'USD', rates)).toBeNull();
  });
});

describe('formatting helpers', () => {
  it('formats rates cleanly without noisy trailing zeros', () => {
    expect(formatRate(6.6802)).toBe('6.6802');
    expect(formatRate(5.136)).toBe('5.136');
    expect(formatRate(0.0411)).toBe('0.0411');
    expect(formatRate(0.0002814)).toBe('0.000281');
  });

  it('formats amounts cleanly with optional grouping', () => {
    expect(formatConvertedAmount(0)).toBe('0');
    expect(formatConvertedAmount(0.1496)).toBe('0.15');
    expect(formatConvertedAmount(0.1492)).toBe('0.149');
    expect(formatConvertedAmount(24.344)).toBe('24.344');
    expect(formatConvertedAmount(12345.678, { useGrouping: true })).toBe('12,345.68');
    expect(formatConvertedAmount(12345.678, { useGrouping: false })).toBe('12345.68');
  });
});
