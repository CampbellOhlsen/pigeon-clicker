import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, formatMultiplier, formatNumber, formatPercent, formatRate, formatWhole } from '../src/format.js';

test('formatNumber handles small, large, negative and bad values', () => {
  assert.equal(formatNumber(0), '0');
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(1000), '1.00K');
  assert.equal(formatNumber(12400), '12.4K');
  assert.equal(formatNumber(3_200_000), '3.20M');
  assert.equal(formatNumber(999_999), '1.00M');
  assert.equal(formatNumber(-2500), '-2.50K');
  assert.equal(formatNumber(Infinity), '0');
  assert.equal(formatNumber(NaN), '0');
  assert.equal(formatNumber('abc'), '0');
  assert.match(formatNumber(1e150), /^1\.00e150$/);
  assert.equal(formatNumber(1.5), '1');
});

test('formatRate keeps one decimal for small rates', () => {
  assert.equal(formatRate(0), '0');
  assert.equal(formatRate(-5), '0');
  assert.equal(formatRate(0.5), '0.5');
  assert.equal(formatRate(2), '2');
  assert.equal(formatRate(2.34), '2.3');
  assert.equal(formatRate(12.5), '12');
  assert.equal(formatRate(1000), '1.00K');
  assert.equal(formatRate(Infinity), '0');
});

test('formatWhole and formatMultiplier are stable', () => {
  assert.equal(formatWhole(0), '0');
  assert.equal(formatWhole(1234), '1,234');
  assert.equal(formatWhole(1_500_000), '1.50M');
  assert.equal(formatWhole(Infinity), '0');
  assert.equal(formatMultiplier(1), 'x1.00');
  assert.equal(formatMultiplier(9.999), 'x10.00');
  assert.equal(formatMultiplier(12.34), 'x12.3');
  assert.equal(formatMultiplier(1500), 'x1.50K');
  assert.equal(formatMultiplier(NaN), 'x1');
});

test('formatDuration shows seconds, minutes, hours and days', () => {
  assert.equal(formatDuration(0), '0s');
  assert.equal(formatDuration(59.9), '59s');
  assert.equal(formatDuration(60), '1m 0s');
  assert.equal(formatDuration(125), '2m 5s');
  assert.equal(formatDuration(3600), '1h 0m');
  assert.equal(formatDuration(3661), '1h 1m');
  assert.equal(formatDuration(90_000), '1d 1h');
  assert.equal(formatDuration(-5), '0s');
});

test('formatPercent multiplies by 100', () => {
  assert.equal(formatPercent(0.5), '50%');
  assert.equal(formatPercent(0.123, 1), '12.3%');
});
