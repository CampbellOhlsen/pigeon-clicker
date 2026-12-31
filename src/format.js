const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc'];

function withCommas(n) {
  return Math.floor(n + 1e-9).toLocaleString('en-US');
}

/**
 * Format a big number for display. Values under 1,000 show exact whole numbers;
 * bigger values use short suffixes (12.4K, 3.20M, ...).
 */
export function formatNumber(value) {
  let n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const negative = n < 0;
  n = Math.abs(n);
  let out;
  if (n < 1000) {
    out = withCommas(n);
  } else {
    let tier = Math.floor(Math.log10(n) / 3);
    tier = Math.min(tier, SUFFIXES.length - 1);
    let scaled = n / Math.pow(1000, tier);
    if (scaled >= 999.5) {
      tier += 1;
      scaled = n / Math.pow(1000, tier);
    }
    if (tier >= SUFFIXES.length) {
      out = n.toExponential(2).replace('e+', 'e');
    } else {
      const decimals = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
      out = `${scaled.toFixed(decimals)}${SUFFIXES[tier]}`;
    }
  }
  return negative ? `-${out}` : out;
}

/** Rate display: keeps a decimal for small incomes so 0.5/s does not show as 0/s. */
export function formatRate(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n < 10) {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
  if (n < 1000) return withCommas(n);
  return formatNumber(n);
}

/** Plain integer display without suffixes (used for levels, peck counts, etc.). */
export function formatWhole(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  if (n < 1e6) return Math.floor(n + 1e-9).toLocaleString('en-US');
  return formatNumber(n);
}

export function formatMultiplier(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'x1';
  if (n < 10) return `x${n.toFixed(2)}`;
  if (n < 100) return `x${n.toFixed(1)}`;
  return `x${formatNumber(n)}`;
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  if (s < 60) return `${s}s`;
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  if (minutes < 60) return `${minutes}m ${seconds}s`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours < 24) return `${hours}h ${mins}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

export function formatPercent(value, digits = 0) {
  return `${(value * 100).toFixed(digits)}%`;
}
