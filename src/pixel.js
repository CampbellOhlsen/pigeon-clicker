// Tiny pixel-art helpers. Every shape snaps to integer canvas pixels so sprites
// stay crisp when the canvas is scaled up with image-rendering: pixelated.

export const OUT = '#221c33';

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function P(ctx, x, y, w = 1, h = 1, color = OUT) {
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), rw, rh);
}

export function ellipse(ctx, cx, cy, rx, ry, color) {
  if (rx < 0 || ry < 0) return;
  ctx.fillStyle = color;
  const ryc = ry + 0.35;
  for (let dy = -ry; dy <= ry; dy += 1) {
    const k = 1 - (dy * dy) / (ryc * ryc);
    const span = Math.floor(rx * Math.sqrt(Math.max(0, k)) + 0.35);
    ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
  }
}

export function line(ctx, x0, y0, x1, y1, color, thick = 1) {
  let ax = Math.round(x0);
  let ay = Math.round(y0);
  const bx = Math.round(x1);
  const by = Math.round(y1);
  const dx = Math.abs(bx - ax);
  const sx = ax < bx ? 1 : -1;
  const dy = -Math.abs(by - ay);
  const sy = ay < by ? 1 : -1;
  let err = dx + dy;
  let guard = 0;
  while (guard < 2000) {
    P(ctx, ax, ay, thick, thick, color);
    if (ax === bx && ay === by) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      ax += sx;
    }
    if (e2 <= dx) {
      err += dx;
      ay += sy;
    }
    guard += 1;
  }
}

export function star(ctx, x, y, size, color, core = '#ffffff') {
  const cx = Math.round(x);
  const cy = Math.round(y);
  if (size <= 1) {
    P(ctx, cx, cy, 1, 1, color);
    return;
  }
  if (size === 2) {
    P(ctx, cx - 1, cy, 3, 1, color);
    P(ctx, cx, cy - 1, 1, 3, color);
    P(ctx, cx, cy, 1, 1, core);
    return;
  }
  P(ctx, cx - 2, cy, 5, 1, color);
  P(ctx, cx, cy - 2, 1, 5, color);
  P(ctx, cx - 1, cy - 1, 3, 3, color);
  P(ctx, cx, cy, 1, 1, core);
}

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
