import { OUT, P, clamp, ellipse, line, makeRng, star } from './pixel.js';
import heroDuskUrl from '../assets/art/hero-pigeon-dusk.png?url';
import heroFedUrl from '../assets/art/hero-pigeon-fed.png?url';
import heroCosmicUrl from '../assets/art/hero-pigeon-cosmic.png?url';
import smallPigeonUrl from '../assets/art/small-pigeon-dusk.png?url';

export const SCENE_W = 480;
export const SCENE_H = 270;
export const PIGEON_ANCHOR = { x: 238, y: 220 };
export const PIGEON_HIT = { x: 238, y: 182, hw: 50, hh: 48 };
export const PORTRAIT = { size: 108, ax: 52, by: 92 };

export function isPigeonHit(x, y) {
  return Math.abs(x - PIGEON_HIT.x) <= PIGEON_HIT.hw && Math.abs(y - PIGEON_HIT.y) <= PIGEON_HIT.hh;
}

// ---------------------------------------------------------------------------
// Licensed pixel-art sprites (see CREDITS.md)
//   Hero pigeon and small pigeons: "Pigeon (Blue Bird Rework)" by Onno
//   Timmerman (Enquest) & Jordan Irwin (AntumDeluge), CC-BY 4.0. The hero uses
//   the right-facing side-view row (row 1), cropped and palette-swapped to the
//   dusk, fed and cosmic colours; the small pigeons use the whole sheet in the
//   dusk colours.
// If a sprite has not loaded, the code-drawn pigeon below is used instead.
// ---------------------------------------------------------------------------

function loadSprite(url) {
  if (typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = url;
  return img;
}

const heroSprites = {
  rough: loadSprite(heroDuskUrl),
  fed: loadSprite(heroFedUrl),
  cosmic: loadSprite(heroCosmicUrl),
};
const smallPigeonSprite = loadSprite(smallPigeonUrl);

function spriteReady(img) {
  return !!(img && img.complete && img.naturalWidth > 0);
}

// Resolves when every licensed sprite has loaded or failed. Never rejects.
export function preloadPigeonArt() {
  const all = [heroSprites.rough, heroSprites.fed, heroSprites.cosmic, smallPigeonSprite].filter(Boolean);
  return Promise.all(
    all.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        })
    )
  ).then(() => undefined);
}

// Hero sheet: 3 columns of 32x32 cells, the right-facing side-view row of the
// AntumDeluge source (three-frame walk cycle). Drawn at 2x, pixel-exact, with
// the cell origin placed so the pigeon sits where the old code-drawn pigeon sat.
const HERO_CELL_W = 32;
const HERO_CELL_H = 32;
const HERO_SCALE = 2;
const HERO_ORIGIN_X = 16;
const HERO_STAND_FRAMES = 3;

// Eye centres (cell pixels) used to keep sunglasses, crowns, hats, the halo
// and the blink aligned with the head in each frame.
const HERO_EYE = [[[29.5, 11.5], [26.5, 9.5], [29.5, 11.5]]];

function heroFrame(time, peck) {
  if (peck >= 0.1) {
    // The source sheet has no peck frames: the walk frames freeze and the
    // whole sprite lunges down in whole-pixel steps with the existing peck
    // timing (`peckP`).
    const col = peck >= 0.45 ? 0 : peck >= 0.25 ? 2 : 1;
    return { row: 0, col, dip: Math.round(peck * 4) };
  }
  const f = ((Math.floor(time * 3.2) % HERO_STAND_FRAMES) + HERO_STAND_FRAMES) % HERO_STAND_FRAMES;
  return { row: 0, col: f, dip: 0 };
}

// ---------------------------------------------------------------------------
// Pigeon palettes (dusk colours matched to the page: grey-blue body, lavender
// shadows, UI gold rim light and cream highlight).
// ---------------------------------------------------------------------------

const PALETTES = {
  rough: {
    body: '#6c7ca8',
    bodyLight: '#96a8d0',
    belly: '#9a8cd2',
    cheek: '#8a86b8',
    wing: '#4a4a78',
    wingDark: '#363a5e',
    stripe: '#25274a',
    tail: '#3c4168',
    tailLight: '#5c6590',
    neckA: '#6c6eb0',
    neckB: '#58b9a8',
    neckDark: '#534a94',
    head: '#7789ac',
    headLight: '#a3b5d6',
    eye: '#ffd23f',
    beak: '#f0b24a',
    beakDark: '#b87a28',
    beakLight: '#ffe08a',
    feet: '#e0895e',
    feetLight: '#ffb884',
    outline: '#17131f',
  },
  fed: {
    body: '#6c84b8',
    bodyLight: '#a6bee8',
    belly: '#b4a8e8',
    cheek: '#9a9ad0',
    wing: '#3c3a68',
    wingDark: '#2e2c54',
    stripe: '#1f2142',
    tail: '#333b66',
    tailLight: '#55619a',
    neckA: '#8f78f0',
    neckB: '#5fd6c0',
    neckDark: '#6b58b8',
    head: '#7389b6',
    headLight: '#a1b9e6',
    eye: '#ffd23f',
    beak: '#ffbe55',
    beakDark: '#b3722c',
    beakLight: '#ffe08a',
    feet: '#e0895e',
    feetLight: '#ffb28a',
    outline: '#17131f',
  },
  cosmic: {
    body: '#4e4cb0',
    bodyLight: '#7775e6',
    belly: '#b9b5ff',
    cheek: '#908eea',
    wing: '#2b2a6a',
    wingDark: '#1a1948',
    stripe: '#0e0d2e',
    tail: '#2c2b74',
    tailLight: '#5a56bd',
    neckA: '#ff7ad9',
    neckB: '#7bdcff',
    neckDark: '#b44de0',
    head: '#4f4db5',
    headLight: '#8886f2',
    eye: '#7bdcff',
    beak: '#ffd36b',
    beakDark: '#b07a2d',
    beakLight: '#fff0ae',
    feet: '#c98cff',
    feetLight: '#e7bcff',
    outline: '#130f2d',
  },
};

const GOLD = '#ffd23f';
const GOLD_LIGHT = '#fff1a6';
const GOLD_DARK = '#c88a24';
const GOLD_OUT = '#6e4512';
const RED = '#e2464f';
const RED_DARK = '#a52637';
const RED_OUT = '#5b1828';
const WHITE = '#fff3d6';

function drawOrbitToast(ctx, x, y) {
  P(ctx, x - 6, y - 4, 12, 8, OUT);
  P(ctx, x - 7, y - 2, 14, 5, OUT);
  P(ctx, x - 5, y - 3, 10, 6, '#d99b3f');
  P(ctx, x - 6, y - 1, 12, 3, '#d99b3f');
  P(ctx, x - 4, y - 2, 8, 4, '#ffe4a3');
  P(ctx, x - 3, y - 1, 5, 2, '#fff4cf');
  P(ctx, x + 1, y, 2, 1, '#d39a45');
  star(ctx, x + 8, y - 7, 2, '#fff1a6');
  star(ctx, x - 9, y + 4, 1, '#7bdcff');
}

// ---------------------------------------------------------------------------
// The pigeon. Local coordinates: (0,0) is between the feet.
// ---------------------------------------------------------------------------

// Code-drawn fallback body, used only if the licensed sprite fails to load.
function drawCodePigeonBase(ctx, p) {
  const { stage, time, pal, bodyCy, bodyRx, bodyRy, headR, neckHalf, hx, hy, tailDy, cosmic } = p;

  // Tail feathers.
  const ty = bodyCy - 5 + tailDy;
  P(ctx, -20, ty - 4, 10, 12, pal.outline);
  P(ctx, -26, ty - 6, 10, 10, pal.outline);
  P(ctx, -33, ty - 5, 9, 7, pal.outline);
  P(ctx, -20, ty - 3, 10, 9, pal.tail);
  P(ctx, -26, ty - 5, 9, 8, pal.tail);
  P(ctx, -32, ty - 4, 8, 5, pal.tail);
  P(ctx, -29, ty - 3, 8, 2, pal.tailLight);
  P(ctx, -24, ty + 1, 8, 2, pal.tailLight);
  P(ctx, -31, ty - 2, 4, 1, pal.tailLight);
  if (cosmic) {
    P(ctx, -27, ty - 2, 1, 1, '#ffd23f');
    P(ctx, -22, ty + 2, 1, 1, '#59f7ff');
  }

  // Legs and feet.
  P(ctx, -11, -15, 6, 12, pal.outline);
  P(ctx, 4, -15, 6, 12, pal.outline);
  P(ctx, -10, -14, 4, 10, pal.feet);
  P(ctx, 5, -14, 4, 10, pal.feet);
  P(ctx, -10, -13, 1, 8, pal.feetLight);
  P(ctx, 5, -13, 1, 8, pal.feetLight);
  P(ctx, -16, -5, 12, 4, pal.outline);
  P(ctx, 3, -5, 13, 4, pal.outline);
  P(ctx, -15, -4, 10, 2, pal.feet);
  P(ctx, 4, -4, 11, 2, pal.feet);
  P(ctx, -15, -4, 3, 1, pal.feetLight);
  P(ctx, 4, -4, 3, 1, pal.feetLight);
  P(ctx, -8, -1, 2, 1, pal.outline);
  P(ctx, 10, -1, 2, 1, pal.outline);

  // Body.
  ellipse(ctx, -4, bodyCy, bodyRx + 1, bodyRy + 1, pal.outline);
  ellipse(ctx, -4, bodyCy, bodyRx, bodyRy, pal.body);
  ellipse(ctx, 0, bodyCy - 7, Math.max(5, bodyRx - 11), Math.max(3, bodyRy - 11), pal.bodyLight);
  ellipse(ctx, 3, bodyCy + 5, Math.max(6, bodyRx - 8), Math.max(4, bodyRy - 8), pal.belly);
  P(ctx, -10, bodyCy + 7, 4, 1, pal.cheek);
  P(ctx, 3, bodyCy + 9, 5, 1, pal.cheek);

  // Wing.
  const wcX = -8;
  const wcY = bodyCy + 1;
  const wrx = Math.min(13, bodyRx - 8);
  const wry = Math.max(6, bodyRy - 8);
  ellipse(ctx, wcX, wcY, wrx + 1, wry + 1, pal.outline);
  ellipse(ctx, wcX, wcY, wrx, wry, pal.wing);
  ellipse(ctx, wcX - 1, wcY + 3, wrx - 4, Math.max(2, wry - 4), pal.wingDark);
  for (let i = 0; i < 3; i += 1) {
    const sx = wcX - wrx + 3 + i;
    const sy = wcY - 3 + i * 4;
    P(ctx, sx, sy, Math.max(4, wrx - 3 - i), 2, pal.stripe);
    P(ctx, sx + 1, sy, Math.max(2, wrx - 6 - i), 1, pal.wingDark);
  }
  P(ctx, wcX - 5, wcY - wry + 2, Math.max(4, wrx - 5), 1, pal.bodyLight);
  P(ctx, wcX - wrx + 2, wcY - 2, 3, 1, pal.wing);

  // Neck (drawn between chest and head so it stretches during a peck).
  const neckBaseX = -2;
  const neckBaseY = bodyCy - 6;
  const neckTop = Math.min(hy, neckBaseY);
  const neckBottom = Math.max(hy, neckBaseY);
  const neckDen = neckBaseY - hy || 1;
  for (let y = Math.round(neckTop); y <= Math.round(neckBottom); y += 1) {
    const t = clamp((y - hy) / neckDen, 0, 1);
    const x = Math.round(hx + (neckBaseX - hx) * t);
    P(ctx, x - neckHalf - 1, y, neckHalf * 2 + 3, 1, pal.outline);
    P(ctx, x - neckHalf, y, neckHalf * 2 + 1, 1, pal.neckA);
    const cyc = (((y - Math.round(hy)) % 9) + 9) % 9;
    if (cyc < 3) P(ctx, x + 2, y, 4, 1, pal.neckB);
    else if (cyc < 5) P(ctx, x + 3, y, 4, 1, pal.neckDark);
    else P(ctx, x + 4, y, 2, 1, pal.neckB);
    P(ctx, x - neckHalf + 1, y, 1, 1, pal.neckDark);
  }

  // Head.
  ellipse(ctx, hx, hy, headR + 1, headR + 1, pal.outline);
  ellipse(ctx, hx, hy, headR, headR, pal.head);
  ellipse(ctx, hx - 3, hy - 4, Math.max(2, headR - 6), Math.max(2, headR - 5), pal.headLight);
  ellipse(ctx, hx + 2, hy + 3, Math.max(2, headR - 5), Math.max(2, headR - 4), pal.cheek);

  if (cosmic) {
    P(ctx, hx - 4, hy + 3, 2, 2, '#fff1a6');
    P(ctx, hx - 1, hy - 7, 1, 1, '#59f7ff');
    if (Math.floor(time * 4) % 2 === 0) P(ctx, hx + 5, hy + 6, 1, 1, '#ff9edb');
  }

  // Beak: a chunky pointy wedge, plus a pale cere bump on top.
  const bx = hx + headR - 2;
  const byk = hy - 2;
  const open = p.peck > 0.3 ? 2 : 0;
  ellipse(ctx, bx + 1, byk - 6, 4, 3, pal.outline);
  ellipse(ctx, bx + 1, byk - 6, 3, 2, '#f3eee4');
  P(ctx, bx, byk - 7, 2, 1, '#fff3d6');

  P(ctx, bx + 1, byk - 4, 6, 1, pal.outline);
  P(ctx, bx, byk - 3, 8, 1, pal.outline);
  P(ctx, bx - 1, byk - 2, 11, 1, pal.outline);
  P(ctx, bx - 1, byk - 1, 13, 1, pal.outline);
  P(ctx, bx - 1, byk, 14, 1, pal.outline);
  P(ctx, bx, byk + 1, 12, 1, pal.outline);
  P(ctx, bx + 1, byk + 2 + open, 9, 1 + open, pal.outline);
  P(ctx, bx + 1, byk + 3 + open, 6, 1, pal.outline);

  P(ctx, bx + 1, byk - 3, 5, 1, pal.beakLight);
  P(ctx, bx, byk - 2, 8, 1, pal.beak);
  P(ctx, bx, byk - 1, 10, 1, pal.beakLight);
  P(ctx, bx, byk, 11, 1, pal.beak);
  P(ctx, bx + 9, byk, 3, 1, pal.beakDark);
  P(ctx, bx + 1, byk + 1, 8, 1, pal.beakDark);
  P(ctx, bx + 2, byk + 2 + open, 6, 1, pal.beakDark);
  P(ctx, bx + 3, byk + 3 + open, 3, 1, pal.beak);
  if (open === 0) P(ctx, bx + 1, byk + 2, 8, 1, pal.outline);

  // Eye.
  if (!(stage >= 4)) {
    if (p.blink) {
      P(ctx, hx + 2, hy - 3, 5, 1, pal.outline);
    } else {
      ellipse(ctx, hx + 4, hy - 3, 4, 4, pal.outline);
      ellipse(ctx, hx + 4, hy - 3, 3, 3, pal.eye);
      P(ctx, hx + 3, hy - 4, 3, 3, '#1c1729');
      P(ctx, hx + 3, hy - 5, 2, 2, '#fff3d6');
      P(ctx, hx + 6, hy - 2, 1, 1, '#fff3d6');
      if (cosmic) P(ctx, hx + 2, hy - 5, 1, 1, '#d9fdff');
    }
  }
}

export function drawPigeon(ctx, ax, by, time, opts = {}) {
  const stage = clamp(Math.floor(opts.stage || 0), 0, 7);
  const peck = clamp(opts.peck || 0, 0, 1);
  const blink = !!opts.blink;
  const cosmetic = opts.cosmetic || null;
  const cosmic = stage === 7;
  const pal = cosmic ? PALETTES.cosmic : stage === 0 ? PALETTES.rough : PALETTES.fed;
  const sprite = cosmic ? heroSprites.cosmic : stage === 0 ? heroSprites.rough : heroSprites.fed;
  const useSprite = spriteReady(sprite);

  const bodyRx = stage === 0 ? 18 : stage === 1 ? 20 : 21;
  const bodyRy = stage === 0 ? 14 : stage === 1 ? 15 : 16;
  const headR = stage === 0 ? 9 : 10;
  const neckHalf = stage === 0 ? 4 : 5;

  // Sprite frame and peck dip (whole screen pixels, so the sprite stays
  // pixel-exact). Everything anchored to the body moves with it.
  const frame = useSprite ? heroFrame(time, peck) : null;
  const spriteDip = useSprite ? frame.dip * HERO_SCALE : 0;

  const idleBob = Math.round(Math.sin(time * 2.2) * 0.55);
  const peckBody = Math.round(peck * 2);
  const bodyDy = idleBob + peckBody + spriteDip;
  const bodyCy = -13 - bodyRy + bodyDy;
  const tailDy = Math.round(Math.sin(time * 2.8 + 0.4) * 0.8 - 3 * peck);

  // Head anchor for the accessories. With the licensed sprite it follows the
  // eye of the current frame, so sunglasses, hats, crowns and the halo stay on
  // the head through idle and peck frames.
  let hx;
  let hy;
  if (useSprite) {
    const eye = HERO_EYE[frame.row][frame.col] || HERO_EYE[0][0];
    hx = Math.round(eye[0] * HERO_SCALE - HERO_ORIGIN_X * HERO_SCALE - 4);
    hy = Math.round(eye[1] * HERO_SCALE - HERO_CELL_H * HERO_SCALE + 4) + spriteDip;
  } else {
    const headBaseCx = stage === 0 ? 14 : 15;
    const headBaseCy = -13 - bodyRy - (stage === 0 ? 13 : 15);
    const headBob = Math.round(Math.sin(time * 2.1 + 0.8) * 0.6);
    hx = headBaseCx + Math.round((stage === 0 ? 9 : 10) * peck) + Math.round(Math.sin(time * 1.3) * 0.35);
    hy = headBaseCy + headBob + Math.round((stage === 0 ? 28 : 33) * peck) + peckBody;
  }
  const ex = hx + 4;
  const ey = hy - 3;
  // The sprite's eye sits higher on the head than the old code-drawn eye, so
  // hats, crowns and the halo shift down a little to sit on the sprite's head.
  const hatDy = useSprite ? 6 : 0;

  const chainCx = useSprite ? 12 : 3;
  const chainTopY = bodyCy - 7;
  const chainBottomY = chainTopY + 10;

  // Soft shadow on the ground.
  ellipse(ctx, ax + 1, by + 1, 25, 4, 'rgba(10,8,22,0.42)');
  ellipse(ctx, ax, by, 16, 2, 'rgba(10,8,22,0.30)');

  ctx.save();
  ctx.translate(ax, by);

  const planetAngle = time * 0.9 + 0.3;
  const planetX = Math.round(Math.cos(planetAngle) * 46);
  const planetY = Math.round(-39 + Math.sin(planetAngle) * 19);
  const planetBehind = planetY < -40;

  // Cosmic glow behind the emperor.
  if (cosmic) {
    ellipse(ctx, -2, -34, 46, 42, 'rgba(130,99,255,0.10)');
    ellipse(ctx, -2, -34, 35, 32, 'rgba(120,210,255,0.10)');
    if (planetBehind) drawOrbitToast(ctx, planetX, planetY);
  }

  // Cape (Royal and Emperor).
  if (stage >= 6) {
    const fill = cosmic ? '#3a1d7a' : '#a6263b';
    const deep = cosmic ? '#291359' : '#7a1b2c';
    const trim = cosmic ? '#ff7ad9' : '#fff3d6';
    const topY = -41 + bodyDy;
    const bottomY = -4;
    for (let y = topY; y <= bottomY; y += 1) {
      const k = clamp((y - topY) / (bottomY - topY), 0, 1);
      const wave = Math.round(Math.sin(time * 3.2 + k * 5.2) * 1.6 * (0.35 + k));
      const left = Math.round(-8 - 28 * Math.pow(k, 1.15) + wave);
      const right = Math.round(8 - 17 * k);
      P(ctx, left - 1, y, right - left + 2, 1, pal.outline);
      P(ctx, left, y, right - left, 1, fill);
      if (k > 0.52) P(ctx, left, y, 2, 1, deep);
      if (k > 0.12) P(ctx, left + 1, y, 1, 1, trim);
      if (y >= bottomY - 1) P(ctx, left, y, right - left, 1, trim);
      if (cosmic && y % 6 === 0) {
        P(ctx, left + 4 + ((y * 5) % 11), y, 1, 1, y % 12 === 0 ? '#59f7ff' : '#ffd23f');
      }
    }
  }

  if (useSprite) {
    // Licensed pixel-art pigeon (2x, pixel-exact).
    ctx.drawImage(
      sprite,
      frame.col * HERO_CELL_W,
      frame.row * HERO_CELL_H,
      HERO_CELL_W,
      HERO_CELL_H,
      -HERO_ORIGIN_X * HERO_SCALE,
      -HERO_CELL_H * HERO_SCALE + spriteDip,
      HERO_CELL_W * HERO_SCALE,
      HERO_CELL_H * HERO_SCALE
    );
  } else {
    drawCodePigeonBase(ctx, {
      stage,
      time,
      peck,
      blink,
      pal,
      bodyCy,
      bodyRx,
      bodyRy,
      headR,
      neckHalf,
      hx,
      hy,
      tailDy,
      cosmic,
    });
  }

  if (stage === 0) {
    // Scruffy little bandage on the wing.
    const wcX = useSprite ? -7 : -8;
    const wcY = useSprite ? bodyCy - 1 : bodyCy + 1;
    P(ctx, wcX, wcY - 3, 8, 5, '#6e3d20');
    P(ctx, wcX + 1, wcY - 2, 6, 3, '#e8c48a');
    P(ctx, wcX + 3, wcY - 2, 1, 3, '#c88a24');
  }

  if (cosmic) {
    const bodyStars = [
      [-14, -3, '#fff1a6'],
      [-8, 8, '#59f7ff'],
      [7, -9, '#ff9edb'],
      [15, 2, '#fff1a6'],
      [-18, -9, '#fff3d6'],
    ];
    bodyStars.forEach(([sx, sy, col], i) => {
      if ((Math.floor(time * 3.5) + i) % 4 !== 0) P(ctx, sx, bodyCy + sy, i % 2 ? 2 : 1, i % 2 ? 2 : 1, col);
    });
    star(ctx, useSprite ? 2 : -10, bodyCy - 2, Math.floor(time * 2.2) % 3 === 0 ? 2 : 1, '#fff1a6');
    P(ctx, useSprite ? 12 : -4, bodyCy + 1, 1, 1, '#59f7ff');
  }

  // Gold chain with a bread medallion (Fancy and above).
  if (stage >= 2) {
    for (let i = 0; i <= 11; i += 1) {
      const t = i / 11;
      const lx = Math.round(chainCx - 8 + 16 * t);
      const ly = Math.round(chainTopY + Math.sin(Math.PI * t) * 10);
      P(ctx, lx - 2, ly - 2, 5, 5, pal.outline);
      P(ctx, lx - 1, ly - 1, 3, 3, i % 2 === 0 ? GOLD : '#e3a82e');
      P(ctx, lx - 1, ly - 1, 1, 1, GOLD_LIGHT);
    }
    // Bread-slice medallion.
    const px = chainCx;
    const py = chainBottomY - 1;
    P(ctx, px - 4, py - 1, 8, 8, GOLD_OUT);
    P(ctx, px - 3, py, 6, 6, GOLD);
    P(ctx, px - 2, py + 1, 4, 4, GOLD_LIGHT);
    P(ctx, px - 1, py + 1, 1, 1, GOLD);
    P(ctx, px + 1, py + 3, 1, 2, GOLD_DARK);
    P(ctx, px - 3, py - 2, 2, 2, GOLD);
    P(ctx, px + 1, py - 2, 2, 2, GOLD);
  }

  // Blink (stages without sunglasses): draw a quick eyelid over the sprite eye.
  if (useSprite && blink && !(stage >= 4)) {
    P(ctx, ex - 1, ey - 2, 3, 2, pal.head);
    P(ctx, ex - 2, ey - 2, 5, 1, pal.outline);
  }

  // Sunglasses (Rich and above).
  if (stage >= 4) {
    const frameCol = cosmic ? '#ffe066' : '#15121d';
    const lens = cosmic ? '#49e9ff' : '#26233b';
    const shine = cosmic ? '#fff3d6' : '#8f8bd9';
    const arm = cosmic ? '#ff9edb' : '#15121d';
    if (useSprite) {
      // Compact pair fitted to the chunky side-view head.
      P(ctx, hx - 9, hy - 6, 8, 2, arm);
      P(ctx, hx - 2, hy - 6, 9, 6, frameCol);
      P(ctx, hx - 1, hy - 5, 7, 4, lens);
      P(ctx, hx, hy - 5, 2, 1, shine);
      P(ctx, hx + 3, hy - 3, 2, 1, shine);
      if (cosmic) {
        P(ctx, hx, hy - 4, 1, 1, '#fff8dc');
        P(ctx, hx + 4, hy - 4, 1, 1, '#fff8dc');
      }
    } else {
    P(ctx, hx - headR + 1, hy - 4, 7, 2, frameCol);
    P(ctx, hx - 1, hy - 6, 9, 6, frameCol);
    P(ctx, hx, hy - 5, 7, 4, lens);
    P(ctx, hx + 1, hy - 5, 2, 1, shine);
    P(ctx, hx + 4, hy - 3, 2, 1, shine);
    P(ctx, hx + 8, hy - 5, 2, 2, arm);
    P(ctx, hx + 10, hy - 6, 8, 6, frameCol);
    P(ctx, hx + 11, hy - 5, 6, 4, lens);
    P(ctx, hx + 12, hy - 5, 2, 1, shine);
    P(ctx, hx + 14, hy - 2, 2, 1, shine);
    if (cosmic) {
      P(ctx, hx + 2, hy - 3, 1, 1, '#fff8dc');
      P(ctx, hx + 13, hy - 3, 1, 1, '#fff8dc');
    }
    }
  }

  // Mafia fedora (stage 5 only; the Royal crown replaces it).
  if (stage === 5) {
    const fx = hx - (useSprite ? 5 : 0);
    for (let i = 0; i <= 9; i += 1) {
      const w = 14 + i;
      const x = fx + 2 - Math.floor(w / 2);
      const y = hy - 24 + i + hatDy;
      P(ctx, x - 1, y, w + 2, 1, OUT);
      P(ctx, x, y, w, 1, '#342d43');
      if (i < 7) P(ctx, x + 2, y, 2, 1, '#4c435e');
      if (i === 0) P(ctx, x + 3, y, w - 6, 1, '#3f374f');
      if (i >= 6 && i <= 8) {
        P(ctx, x, y, w, 1, '#d94f57');
        P(ctx, x + 2, y, Math.max(3, w - 10), 1, '#f07076');
      }
    }
    P(ctx, fx - 13, hy - 14 + hatDy, 30, 4, OUT);
    P(ctx, fx - 12, hy - 13 + hatDy, 28, 2, '#2c2739');
    P(ctx, fx - 9, hy - 13 + hatDy, 17, 1, '#4b425d');
    P(ctx, fx + 14, hy - 15 + hatDy, 4, 3, OUT);
    P(ctx, fx + 15, hy - 14 + hatDy, 2, 1, '#3b334c');
  }

  // Royal crown and Imperial Star Crown.
  if (stage >= 6) {
    const cx = hx - (useSprite ? 5 : 0);
    if (!cosmic) {
      // Spikes behind the band.
      P(ctx, cx - 7, hy - 21 + hatDy, 5, 9, OUT);
      P(ctx, cx - 6, hy - 20 + hatDy, 3, 8, GOLD);
      P(ctx, cx - 6, hy - 19 + hatDy, 1, 5, GOLD_LIGHT);
      P(ctx, cx + 5, hy - 21 + hatDy, 5, 9, OUT);
      P(ctx, cx + 6, hy - 20 + hatDy, 3, 8, GOLD);
      P(ctx, cx + 6, hy - 19 + hatDy, 1, 5, GOLD_LIGHT);
      P(ctx, cx - 1, hy - 27 + hatDy, 6, 15, OUT);
      P(ctx, cx, hy - 26 + hatDy, 4, 14, GOLD);
      P(ctx, cx, hy - 25 + hatDy, 1, 9, GOLD_LIGHT);
      P(ctx, cx + 1, hy - 28 + hatDy, 3, 3, OUT);
      P(ctx, cx + 1, hy - 28 + hatDy, 2, 2, GOLD_LIGHT);
      P(ctx, cx - 6, hy - 22 + hatDy, 2, 2, OUT);
      P(ctx, cx - 6, hy - 22 + hatDy, 1, 1, GOLD_LIGHT);
      P(ctx, cx + 6, hy - 22 + hatDy, 2, 2, OUT);
      P(ctx, cx + 6, hy - 22 + hatDy, 1, 1, GOLD_LIGHT);
      // Band.
      P(ctx, cx - 8, hy - 14 + hatDy, 20, 8, GOLD_OUT);
      P(ctx, cx - 7, hy - 13 + hatDy, 18, 6, GOLD);
      P(ctx, cx - 6, hy - 13 + hatDy, 14, 1, GOLD_LIGHT);
      P(ctx, cx - 7, hy - 10 + hatDy, 18, 1, '#d99b22');
      P(ctx, cx - 4, hy - 11 + hatDy, 3, 3, '#ef4f6a');
      P(ctx, cx - 4, hy - 11 + hatDy, 1, 1, '#ffb3c0');
      P(ctx, cx + 1, hy - 12 + hatDy, 4, 4, '#4bd8ff');
      P(ctx, cx + 2, hy - 11 + hatDy, 2, 2, '#c6f8ff');
      P(ctx, cx + 7, hy - 11 + hatDy, 2, 2, '#8dff9b');
    } else {
      // Imperial Star Crown: taller, neon-edged and orbited by stardust.
      P(ctx, cx - 8, hy - 24 + hatDy, 6, 12, '#2a1f5c');
      P(ctx, cx - 7, hy - 23 + hatDy, 4, 11, '#ffe066');
      P(ctx, cx - 7, hy - 22 + hatDy, 1, 7, '#fff8dc');
      P(ctx, cx + 6, hy - 24 + hatDy, 6, 12, '#2a1f5c');
      P(ctx, cx + 7, hy - 23 + hatDy, 4, 11, '#ffe066');
      P(ctx, cx + 7, hy - 22 + hatDy, 1, 7, '#fff8dc');
      P(ctx, cx - 2, hy - 30 + hatDy, 7, 18, '#2a1f5c');
      P(ctx, cx - 1, hy - 29 + hatDy, 5, 17, '#ffd23f');
      P(ctx, cx - 1, hy - 28 + hatDy, 1, 12, '#fff8dc');
      P(ctx, cx + 3, hy - 27 + hatDy, 1, 11, '#59f7ff');
      // Spiked tips.
      P(ctx, cx - 7, hy - 26 + hatDy, 4, 3, '#2a1f5c');
      P(ctx, cx - 6, hy - 26 + hatDy, 2, 2, '#59f7ff');
      P(ctx, cx + 7, hy - 26 + hatDy, 4, 3, '#2a1f5c');
      P(ctx, cx + 8, hy - 26 + hatDy, 2, 2, '#59f7ff');
      star(ctx, cx + 2, hy - 31 + hatDy, 3, '#59f7ff', '#fff3d6');
      // Band.
      P(ctx, cx - 9, hy - 14 + hatDy, 22, 8, '#2a1f5c');
      P(ctx, cx - 8, hy - 13 + hatDy, 20, 6, '#ffd23f');
      P(ctx, cx - 7, hy - 13 + hatDy, 16, 1, '#fff8dc');
      P(ctx, cx - 8, hy - 10 + hatDy, 20, 1, '#d99b22');
      P(ctx, cx - 5, hy - 12 + hatDy, 3, 4, '#ff6b9d');
      P(ctx, cx - 5, hy - 12 + hatDy, 1, 1, '#ffd6e6');
      P(ctx, cx, hy - 13 + hatDy, 5, 5, '#49e9ff');
      P(ctx, cx + 1, hy - 12 + hatDy, 3, 3, '#e9feff');
      P(ctx, cx + 7, hy - 12 + hatDy, 3, 3, '#b28cff');
      P(ctx, cx + 8, hy - 11 + hatDy, 1, 1, '#fff3d6');
      // Tiny crown sparkles.
      const cs = Math.floor(time * 4) % 3;
      if (cs !== 0) star(ctx, cx - 12, hy - 20 + hatDy, 1, '#ffd23f');
      if (cs !== 1) star(ctx, cx + 15, hy - 17 + hatDy, 2, '#7bdcff');
    }
  }

  // White collar and tiny business tie (Business and above).
  if (stage >= 3) {
    const tieX = chainCx + 4;
    const tieY = chainTopY + 1;
    P(ctx, tieX - 6, tieY - 1, 5, 2, WHITE);
    P(ctx, tieX + 2, tieY - 1, 5, 2, '#e8dfcc');
    P(ctx, tieX - 2, tieY + 1, 5, 2, '#f4ecda');
    // Tie outline.
    P(ctx, tieX - 4, tieY, 9, 5, OUT);
    P(ctx, tieX - 3, tieY + 4, 8, 5, OUT);
    P(ctx, tieX - 2, tieY + 8, 7, 5, OUT);
    P(ctx, tieX - 1, tieY + 12, 5, 3, OUT);
    P(ctx, tieX, tieY + 14, 3, 2, OUT);
    // Tie fill.
    P(ctx, tieX - 3, tieY + 1, 7, 4, RED);
    P(ctx, tieX - 2, tieY + 1, 3, 1, '#ff7a80');
    P(ctx, tieX - 2, tieY + 5, 6, 4, '#d63a47');
    P(ctx, tieX - 1, tieY + 9, 5, 2, RED);
    P(ctx, tieX, tieY + 11, 3, 3, '#c2303c');
    P(ctx, tieX, tieY + 14, 3, 2, '#c2303c');
    P(ctx, tieX + 1, tieY + 6, 2, 2, '#ff7a80');
    P(ctx, tieX + 1, tieY + 10, 2, 1, '#a52637');
  }

  // Crimson Scarf cosmetic.
  if (cosmetic === 'scarf') {
    const sy = chainTopY + 1;
    P(ctx, chainCx - 9, sy - 3, 22, 8, RED_OUT);
    P(ctx, chainCx - 8, sy - 2, 20, 6, RED);
    P(ctx, chainCx - 6, sy - 2, 13, 1, '#ff8a86');
    P(ctx, chainCx - 8, sy + 2, 20, 1, RED_DARK);
    P(ctx, chainCx + 8, sy - 1, 3, 4, '#f06a70');
    for (let i = 0; i <= 9; i += 1) {
      const wx = chainCx - 7 - Math.round(i * 0.75) + Math.round(Math.sin(time * 4.2 + i * 0.55) * 1.3);
      const wy = sy + 3 + i;
      P(ctx, wx - 3, wy, 7, 1, RED_OUT);
      P(ctx, wx - 2, wy, 5, 1, RED);
      if (i % 3 === 0) P(ctx, wx - 1, wy, 3, 1, '#ff8a86');
      if (i % 4 === 3) P(ctx, wx - 1, wy, 2, 1, RED_DARK);
    }
  }

  // Diamond Chain cosmetic.
  if (cosmetic === 'diamond') {
    for (let i = 0; i <= 10; i += 1) {
      const t = i / 10;
      const lx = Math.round(chainCx - 9 + 18 * t);
      const ly = Math.round(chainTopY + 1 + Math.sin(Math.PI * t) * 11);
      P(ctx, lx - 2, ly - 2, 5, 5, '#1c4a5e');
      P(ctx, lx - 1, ly - 1, 3, 3, i % 2 === 0 ? '#e6fbff' : '#7bdcff');
      if (i % 3 === 0) P(ctx, lx - 1, ly - 1, 1, 1, '#fff3d6');
    }
    const dx = chainCx;
    const dy = chainBottomY + 1;
    P(ctx, dx - 1, dy - 5, 3, 2, '#12394a');
    P(ctx, dx - 3, dy - 3, 7, 3, '#12394a');
    P(ctx, dx - 5, dy, 11, 4, '#12394a');
    P(ctx, dx - 3, dy + 4, 7, 3, '#12394a');
    P(ctx, dx - 1, dy + 7, 3, 2, '#12394a');
    P(ctx, dx, dy - 4, 1, 1, '#e9feff');
    P(ctx, dx - 2, dy - 2, 5, 2, '#bdf4ff');
    P(ctx, dx - 4, dy, 9, 3, '#7bdcff');
    P(ctx, dx - 2, dy + 3, 5, 2, '#4fb8dc');
    P(ctx, dx, dy + 5, 1, 1, '#4fb8dc');
    P(ctx, dx - 3, dy, 2, 2, '#fff3d6');
    P(ctx, dx + 2, dy + 1, 1, 1, '#e9feff');
  }

  // Golden Halo cosmetic.
  if (cosmetic === 'halo') {
    const above = stage >= 7 ? 37 : stage === 6 ? 33 : 26;
    const haloY = hy - above + hatDy + Math.round(Math.sin(time * 3) * 1.4);
    const hc = hx + (useSprite ? -3 : 1);
    P(ctx, hc - 5, haloY - 3, 11, 2, '#ffd23f');
    P(ctx, hc - 8, haloY - 2, 4, 2, '#ffd23f');
    P(ctx, hc + 5, haloY - 2, 4, 2, '#ffd23f');
    P(ctx, hc - 9, haloY, 3, 3, GOLD_DARK);
    P(ctx, hc + 7, haloY, 3, 3, GOLD_DARK);
    P(ctx, hc - 8, haloY + 2, 4, 2, GOLD);
    P(ctx, hc + 5, haloY + 2, 4, 2, GOLD);
    P(ctx, hc - 5, haloY + 3, 11, 1, '#d99b22');
    P(ctx, hc - 4, haloY - 2, 8, 1, '#fff8dc');
    P(ctx, hc - 7, haloY - 1, 3, 1, '#fff1a6');
    P(ctx, hc - 12, haloY - 4, 2, 2, '#fff8dc');
    P(ctx, hc + 11, haloY - 3, 2, 2, '#fff8dc');
  }

  // Star Aura cosmetic.
  if (cosmetic === 'aura') {
    const colors = ['#ffd23f', '#7bdcff', '#ff9edb', '#fff8dc', '#a5ffb0'];
    for (let i = 0; i < 5; i += 1) {
      const a = time * 1.6 + i * ((Math.PI * 2) / 5);
      const sx = Math.round(Math.cos(a) * 39);
      const sy = Math.round(-36 + Math.sin(a) * 26);
      const twinkle = Math.sin(time * 5 + i * 1.7) > 0.2;
      star(ctx, sx, sy, twinkle ? 2 : 1, colors[i]);
      if (twinkle) P(ctx, sx - 1, sy, 1, 1, '#fff3d6');
    }
  }

  // Orbiting toast planet for the Intergalactic Bread Emperor.
  if (cosmic && !planetBehind) drawOrbitToast(ctx, planetX, planetY);

  ctx.restore();
}

export function createPortraitCanvas(stage, cosmetic = null, time = 0.9) {
  const canvas = document.createElement('canvas');
  canvas.width = PORTRAIT.size;
  canvas.height = PORTRAIT.size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawPigeon(ctx, PORTRAIT.ax, PORTRAIT.by, time, { stage, peck: 0, blink: false, cosmetic });
  return canvas;
}

// ---------------------------------------------------------------------------
// Park background (cached once, then drawn every frame)
// ---------------------------------------------------------------------------

let backgroundCache = null;

const PATH_TOP = 148;
const PATH_BOTTOM = 270;

function pathBounds(y) {
  // The path reaches the top of the lawn (y 148). Above the hedge line (y 164)
  // the same fan angle carries on, so the path narrows into the hedge gap.
  const s = (y - 164) / 106;
  const sway = Math.sin(clamp(s, 0, 1) * Math.PI);
  return {
    left: 190 - 150 * s + 8 * sway,
    right: 292 + 148 * s - 6 * sway,
  };
}

function addBuilding(ctx, x, w, top, color, rng, opts = {}) {
  const base = opts.base || 152;
  const winDark = opts.winDark || '#211c38';
  const winLit = opts.winLit || '#ffd23f';
  const trim = opts.trim || '#4a416c';
  P(ctx, x, top, w, base - top, color);
  P(ctx, x, top, w, 2, trim);
  P(ctx, x + w - 2, top + 2, 2, base - top - 2, 'rgba(8,8,22,0.25)');
  if (opts.step) {
    P(ctx, x + Math.floor(w * 0.2), top - 6, Math.ceil(w * 0.6), 6, color);
    P(ctx, x + Math.floor(w * 0.2), top - 6, Math.ceil(w * 0.6), 1, trim);
  }
  const startY = top + (opts.step ? 9 : 7);
  for (let wy = startY; wy < base - 8; wy += 9) {
    for (let wx = x + 4; wx < x + w - 4; wx += 8) {
      const lit = rng() < (opts.litChance ?? 0.4);
      P(ctx, wx, wy, 3, 4, lit ? winLit : winDark);
      if (lit && rng() < 0.35) P(ctx, wx, wy, 1, 1, '#fff1a6');
    }
  }
}

function drawTree(ctx, cx, baseY, scale) {
  const s = scale;
  const cy = baseY - 100 * s;
  const trunkTop = cy + 24 * s;
  const ii = (v) => Math.round(v);

  ellipse(ctx, cx + 3, baseY + 1, 34 * s, 5 * s, 'rgba(8,10,24,0.40)');

  // Trunk and roots.
  P(ctx, cx - 9 * s, trunkTop, 18 * s, baseY - trunkTop, '#241c30');
  P(ctx, cx - 7 * s, trunkTop + 2, 14 * s, baseY - trunkTop - 2, '#3f2c35');
  P(ctx, cx - 5 * s, trunkTop + 4, 4 * s, baseY - trunkTop - 8, '#6b4a35');
  P(ctx, cx + 4 * s, trunkTop + 10, 2 * s, baseY - trunkTop - 16, '#2f2334');
  P(ctx, cx + 6 * s, trunkTop + 4, Math.max(1, ii(2 * s)), baseY - trunkTop - 10, '#c88a24');
  P(ctx, cx - 15 * s, baseY - 5, 30 * s, 5, '#241c30');
  P(ctx, cx - 21 * s, baseY - 2, 12 * s, 4, '#241c30');
  P(ctx, cx + 9 * s, baseY - 3, 13 * s, 4, '#241c30');
  P(ctx, cx - 14 * s, baseY - 4, 26 * s, 3, '#3f2c35');
  line(ctx, cx + 2 * s, trunkTop + 12 * s, cx + 27 * s, cy + 18 * s, '#241c30', Math.max(2, ii(4 * s)));
  line(ctx, cx - 3 * s, trunkTop + 8 * s, cx - 27 * s, cy + 16 * s, '#241c30', Math.max(2, ii(4 * s)));

  const clusters = (color, list) => {
    for (const [dx, dy, rx, ry] of list) {
      ellipse(ctx, cx + dx * s, cy + dy * s, rx * s, ry * s, color);
    }
  };

  clusters('#17303c', [
    [-8, 0, 38, 30],
    [26, -8, 26, 24],
    [10, 14, 32, 22],
    [-32, 12, 20, 18],
    [34, 12, 16, 16],
  ]);
  clusters('#1e4250', [
    [-4, -4, 32, 24],
    [22, -12, 20, 17],
    [8, 10, 26, 17],
    [-26, 8, 15, 13],
    [30, 9, 12, 11],
  ]);
  clusters('#295c60', [
    [-8, -10, 22, 15],
    [18, -17, 13, 10],
    [4, 4, 16, 10],
    [-24, 3, 10, 8],
    [27, 2, 8, 7],
  ]);
  clusters('#3a7a72', [
    [-10, -15, 11, 6],
    [12, -21, 8, 4],
    [-22, -1, 6, 4],
    [4, -1, 7, 4],
    [24, -3, 5, 3],
  ]);
  // Gold rim light from the dusk sun on the upper-right of the canopy.
  clusters('#c99a45', [
    [-2, -19, 9, 3],
    [14, -24, 7, 2],
    [6, -8, 5, 2],
    [25, -8, 4, 2],
    [-24, -1, 4, 2],
  ]);
  clusters('#ffd23f', [
    [14, -25, 4, 1],
    [-4, -21, 4, 1],
    [25, -9, 2, 1],
  ]);

  // Chunky leaf clumps around the silhouette.
  const rng = makeRng(Math.round(cx * 13 + 7));
  const cols = ['#17303c', '#1e4250', '#295c60', '#3a7a72'];
  for (let i = 0; i < 22; i += 1) {
    const a = rng() * Math.PI * 2;
    const r = 0.78 + rng() * 0.3;
    const lx = cx + Math.cos(a) * 45 * s * r;
    const ly = cy + Math.sin(a) * 34 * s * r;
    const picked = cols[Math.floor(rng() * cols.length)];
    P(ctx, lx, ly, Math.max(2, 3 * s), Math.max(2, 2 * s), i % 7 === 3 ? '#d9a84a' : picked);
  }
}

function drawBench(ctx) {
  ellipse(ctx, 70, 199, 46, 5, 'rgba(8,10,24,0.40)');
  // Back supports and slats.
  P(ctx, 48, 158, 5, 26, '#221c33');
  P(ctx, 92, 158, 5, 26, '#221c33');
  const slat = (y) => {
    P(ctx, 39, y - 1, 70, 7, OUT);
    P(ctx, 40, y, 68, 5, '#7a4a2e');
    P(ctx, 41, y, 66, 1, '#d99a4f');
    P(ctx, 41, y + 4, 66, 1, '#4a2c24');
  };
  slat(160);
  slat(167);
  slat(174);
  // Armrests.
  P(ctx, 32, 164, 13, 5, '#1e1932');
  P(ctx, 33, 164, 10, 1, '#4a416c');
  P(ctx, 33, 169, 5, 15, '#221c33');
  P(ctx, 101, 164, 13, 5, '#1e1932');
  P(ctx, 102, 164, 10, 1, '#4a416c');
  P(ctx, 103, 169, 5, 15, '#221c33');
  // Seat.
  P(ctx, 34, 181, 77, 8, OUT);
  P(ctx, 35, 182, 75, 6, '#855234');
  P(ctx, 36, 182, 73, 1, '#e0a65a');
  P(ctx, 36, 187, 73, 1, '#4a2c24');
  P(ctx, 35, 189, 6, 11, '#221c33');
  P(ctx, 102, 189, 6, 11, '#221c33');
  P(ctx, 33, 198, 10, 3, OUT);
  P(ctx, 100, 198, 10, 3, OUT);
  // Crumbs left on the seat.
  P(ctx, 59, 180, 3, 3, OUT);
  P(ctx, 60, 180, 2, 2, '#ffd23f');
  P(ctx, 84, 181, 2, 2, '#e8b04a');
  P(ctx, 86, 182, 1, 1, '#ffd23f');
}

function drawBinBase(ctx) {
  ellipse(ctx, 136, 197, 17, 3, 'rgba(8,10,24,0.40)');
  P(ctx, 125, 170, 22, 26, OUT);
  P(ctx, 127, 172, 18, 22, '#2c3f5c');
  P(ctx, 129, 172, 2, 22, '#4a6f8f');
  P(ctx, 135, 172, 2, 22, '#3a5675');
  P(ctx, 141, 172, 2, 22, '#4a6f8f');
  P(ctx, 127, 181, 18, 2, '#1f2c46');
  P(ctx, 127, 191, 18, 2, '#1f2c46');
  P(ctx, 124, 166, 24, 5, OUT);
  P(ctx, 125, 167, 22, 3, '#3e5a7a');
  P(ctx, 127, 167, 16, 1, '#d9a84a');
  P(ctx, 133, 162, 6, 4, OUT);
  P(ctx, 134, 163, 4, 2, '#3e5a7a');
  P(ctx, 131, 161, 10, 2, OUT);
  P(ctx, 132, 161, 8, 1, '#6b7fae');
  // A tiny "no littering" plate.
  P(ctx, 131, 176, 10, 4, '#d8c9b0');
  P(ctx, 132, 177, 8, 1, '#3a2a2e');
  P(ctx, 134, 179, 4, 1, '#3a2a2e');
}

function drawLamp(ctx) {
  ellipse(ctx, 390, 187, 15, 3, 'rgba(8,10,24,0.40)');
  // Glow around the lantern.
  ellipse(ctx, 390, 86, 22, 19, 'rgba(255,210,63,0.16)');
  ellipse(ctx, 390, 86, 15, 13, 'rgba(255,210,63,0.22)');
  // Pole.
  P(ctx, 386, 96, 8, 86, OUT);
  P(ctx, 388, 98, 4, 82, '#221c33');
  P(ctx, 388, 98, 1, 80, '#4a416c');
  P(ctx, 383, 108, 14, 3, OUT);
  P(ctx, 384, 108, 12, 1, '#3e365e');
  P(ctx, 380, 180, 20, 7, OUT);
  P(ctx, 382, 180, 16, 5, '#2a2440');
  P(ctx, 384, 180, 10, 1, '#a99bc4');
  P(ctx, 377, 186, 26, 3, OUT);
  // Lantern cap.
  P(ctx, 384, 70, 12, 3, OUT);
  P(ctx, 381, 73, 18, 3, OUT);
  P(ctx, 385, 70, 10, 2, '#2a2440');
  P(ctx, 383, 73, 14, 2, '#221c33');
  P(ctx, 388, 66, 4, 5, OUT);
  P(ctx, 389, 66, 2, 3, '#3e365e');
  // Lantern glass.
  P(ctx, 379, 76, 23, 21, OUT);
  P(ctx, 381, 78, 19, 17, '#ffd23f');
  P(ctx, 383, 80, 15, 6, '#fff1a6');
  P(ctx, 382, 88, 3, 5, '#ffe286');
  P(ctx, 396, 84, 2, 9, '#e8ae3a');
  P(ctx, 386, 78, 2, 17, '#221c33');
  P(ctx, 380, 86, 21, 2, '#221c33');
  P(ctx, 380, 95, 21, 2, '#221c33');
  // Sparkle glints.
  P(ctx, 373, 80, 3, 1, '#fff8dc');
  P(ctx, 374, 79, 1, 3, '#fff8dc');
  P(ctx, 406, 92, 2, 2, '#ffe9a8');
}

function drawFlowerBed(ctx) {
  ellipse(ctx, 407, 197, 57, 10, 'rgba(8,10,24,0.38)');
  ellipse(ctx, 407, 196, 56, 9, '#33262e');
  ellipse(ctx, 407, 196, 52, 7, '#4a342e');
  // Little stone border along the top rim.
  for (let x = 356; x <= 456; x += 9) {
    const rimY = 189 + Math.round(Math.abs(x - 407) / 28);
    P(ctx, x, rimY, 6, 3, OUT);
    P(ctx, x + 1, rimY, 4, 2, x % 2 === 0 ? '#5f568f' : '#4a416c');
    P(ctx, x + 1, rimY, 3, 1, '#a99bc4');
  }
  const flowers = [
    [361, 12, '#ff6b5e'],
    [371, 16, '#ffd23f'],
    [381, 11, '#fff3d6'],
    [391, 17, '#ff9edb'],
    [402, 14, '#ffd23f'],
    [413, 16, '#ff6b5e'],
    [424, 11, '#fff3d6'],
    [435, 17, '#a78bfa'],
    [446, 13, '#ffd23f'],
    [455, 10, '#ff9edb'],
    [367, 8, '#a78bfa'],
    [407, 9, '#fff3d6'],
    [440, 8, '#ff6b5e'],
  ];
  for (const [x, h, color] of flowers) {
    const top = 196 - h;
    P(ctx, x, top + 2, 1, h - 2, '#2c6468');
    P(ctx, x - 3, top + 7, 3, 1, '#3d8578');
    P(ctx, x + 1, top + 9, 3, 1, '#3d8578');
    P(ctx, x - 2, top - 1, 5, 5, OUT);
    P(ctx, x - 1, top, 3, 3, color);
    P(ctx, x - 2, top + 1, 5, 1, color);
    P(ctx, x, top + 1, 1, 1, color === '#ffd23f' ? '#fff8dc' : '#ffd23f');
    if (color === '#fff3d6') P(ctx, x, top + 2, 1, 1, '#ffd23f');
  }
}

function buildBackground() {
  const canvas = document.createElement('canvas');
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Sky bands.
  const bands = [
    [0, 28, '#13122b'],
    [28, 24, '#1a1a3a'],
    [52, 22, '#222047'],
    [74, 22, '#2c2753'],
    [96, 20, '#4a3466'],
    [116, 20, '#7d4a70'],
    [136, 22, '#c88a3a'],
  ];
  for (const [y, h, color] of bands) P(ctx, 0, y, SCENE_W, h, color);

  // Warm gold glow along the horizon, behind the skyline.
  ellipse(ctx, 396, 128, 170, 46, 'rgba(255,210,63,0.16)');
  ellipse(ctx, 396, 132, 100, 28, 'rgba(255,210,63,0.18)');
  ellipse(ctx, 220, 130, 200, 30, 'rgba(255,210,63,0.08)');
  P(ctx, 0, 146, SCENE_W, 8, 'rgba(255,210,63,0.14)');

  // Dither the sky bands a little.
  const dither = makeRng(21);
  for (let y = 26; y < 150; y += 8) {
    for (let x = (y % 16 === 2 ? 0 : 3); x < SCENE_W; x += 6) {
      if (dither() < 0.55) P(ctx, x, y, 2, 2, 'rgba(255,243,214,0.05)');
      if (dither() < 0.35) P(ctx, x + 2, y + 2, 1, 1, y > 100 ? 'rgba(255,210,63,0.08)' : 'rgba(255,243,214,0.05)');
    }
  }

  // Sun (a UI-gold moon-like disc with a warm halo at late dusk).
  const sunX = 396;
  const sunY = 40;
  ellipse(ctx, sunX, sunY, 28, 28, 'rgba(255,210,63,0.16)');
  ellipse(ctx, sunX, sunY, 23, 23, 'rgba(255,210,63,0.28)');
  ellipse(ctx, sunX, sunY, 18, 18, '#ffd23f');
  ellipse(ctx, sunX, sunY, 15, 15, '#ffe286');
  ellipse(ctx, sunX - 3, sunY - 3, 9, 9, '#fff8dc');
  P(ctx, sunX - 38, sunY - 1, 6, 2, 'rgba(255,210,63,0.80)');
  P(ctx, sunX + 32, sunY - 1, 6, 2, 'rgba(255,210,63,0.80)');
  P(ctx, sunX - 1, sunY - 39, 2, 6, 'rgba(255,210,63,0.80)');
  P(ctx, sunX - 1, sunY + 33, 2, 6, 'rgba(255,210,63,0.80)');

  // Chunky pixel clouds in dusty lavender.
  const cloud = (x, y, scale = 1, alpha = 1) => {
    ctx.globalAlpha = alpha;
    const s = scale;
    P(ctx, x - 28 * s, y, 56 * s, 8 * s, '#8577b8');
    P(ctx, x - 20 * s, y - 6 * s, 34 * s, 8 * s, '#8577b8');
    P(ctx, x - 8 * s, y - 12 * s, 22 * s, 7 * s, '#9d8fc9');
    P(ctx, x + 6 * s, y - 7 * s, 20 * s, 8 * s, '#8577b8');
    P(ctx, x - 24 * s, y + 6 * s, 44 * s, 3 * s, '#5c518f');
    P(ctx, x - 6 * s, y + 3 * s, 24 * s, 2 * s, '#5c518f');
    P(ctx, x - 4 * s, y - 11 * s, 10 * s, 2 * s, '#c7b9e6');
    ctx.globalAlpha = 1;
  };
  cloud(74, 44, 1, 0.96);
  cloud(236, 28, 0.8, 0.9);
  cloud(318, 68, 0.65, 0.75);
  cloud(180, 70, 0.55, 0.6);

  // Far skyline.
  const farRng = makeRng(99);
  const far = [
    [-4, 30, 100], [24, 22, 88], [50, 34, 106], [86, 24, 94], [112, 32, 112],
    [148, 24, 100], [176, 30, 118], [212, 34, 96], [250, 22, 108], [276, 30, 92],
    [308, 24, 110], [336, 30, 98], [370, 26, 116], [400, 32, 90], [436, 24, 104], [460, 26, 112],
  ];
  for (const [x, w, top] of far) {
    const col = farRng() < 0.5 ? '#332c55' : '#2c264a';
    P(ctx, x, top, w, 154 - top, col);
    P(ctx, x, top, w, 2, '#4a416c');
    for (let wy = top + 7; wy < 142; wy += 9) {
      for (let wx = x + 4; wx < x + w - 4; wx += 8) {
        if (farRng() < 0.3) P(ctx, wx, wy, 3, 3, '#f2c24a');
      }
    }
  }

  // Near skyline.
  const nearRng = makeRng(41);
  const near = [
    [0, 32, 114, '#342d4f'],
    [32, 30, 98, '#2a2440'],
    [62, 26, 122, '#3b335c'],
    [108, 34, 108, '#2a2440'],
    [142, 34, 92, '#342d4f'],
    [176, 26, 116, '#2e2850'],
    [296, 30, 112, '#342d4f'],
    [326, 36, 94, '#282340'],
    [362, 38, 118, '#3b335c'],
    [400, 40, 100, '#2a2440'],
    [440, 28, 122, '#342d4f'],
    [468, 16, 108, '#282340'],
  ];
  for (const [x, w, top, color] of near) {
    addBuilding(ctx, x, w, top, color, nearRng, {
      step: x === 32 || x === 326 || x === 400,
      litChance: 0.42,
      trim: '#4a416c',
    });
  }
  // Antenna and water tower silhouettes.
  P(ctx, 119, 96, 2, 12, '#3e365e');
  P(ctx, 114, 96, 12, 2, '#3e365e');
  P(ctx, 147, 78, 2, 14, '#3e365e');
  P(ctx, 152, 82, 2, 10, '#3e365e');
  P(ctx, 145, 76, 10, 3, '#3e365e');
  P(ctx, 144, 79, 12, 6, '#2a2440');
  P(ctx, 145, 80, 10, 1, '#4a416c');
  P(ctx, 337, 82, 2, 12, '#3e365e');
  P(ctx, 334, 82, 8, 2, '#3e365e');

  // Lawn.
  P(ctx, 0, 148, SCENE_W, 122, '#1f3f4a');
  P(ctx, 0, 148, SCENE_W, 9, '#27525c');
  P(ctx, 0, 157, SCENE_W, 8, '#224852');
  for (let y = 166; y < 270; y += 24) {
    P(ctx, 0, y, SCENE_W, 12, 'rgba(167,139,250,0.045)');
    P(ctx, 0, y + 12, SCENE_W, 1, 'rgba(8,12,26,0.22)');
  }
  const grassRng = makeRng(7);
  for (let i = 0; i < 240; i += 1) {
    const gx = Math.floor(grassRng() * SCENE_W);
    const gy = 153 + Math.floor(grassRng() * 114);
    const col = grassRng() < 0.45 ? '#3f857c' : '#2c646b';
    const tuft = i % 17 === 3 ? '#c9a04a' : col;
    P(ctx, gx, gy, 1, 2, tuft);
    if (grassRng() < 0.55) {
      P(ctx, gx - 1, gy + 1, 1, 1, tuft);
      P(ctx, gx + 1, gy + 1, 1, 1, tuft);
    }
  }

  // Trees.
  drawTree(ctx, 68, 184, 1);
  drawTree(ctx, 432, 176, 0.82);

  // Hedge (with a gap where the path begins).
  const hedgeRng = makeRng(55);
  const hedgeXs = [8, 34, 60, 86, 112, 138, 160, 318, 344, 370, 396, 422, 448, 472];
  for (const hx of hedgeXs) {
    ellipse(ctx, hx, 162, 16, 9, '#17303c');
    ellipse(ctx, hx - 1, 160, 14, 7, '#1e4250');
    ellipse(ctx, hx - 4, 158, 8, 4, '#295c60');
    for (let k = 0; k < 5; k += 1) {
      P(ctx, hx - 12 + Math.floor(hedgeRng() * 24), 156 + Math.floor(hedgeRng() * 9), 2, 2, hedgeRng() < 0.5 ? '#c9a04a' : '#17303c');
    }
  }

  // Path: fill the mortar from the top of the lawn, then lay cobblestones in
  // path space (u across the path, rows in perspective), so every stone and
  // joint fans out along the path angle and grows toward the viewer.
  for (let y = PATH_TOP; y < PATH_BOTTOM; y += 1) {
    const b = pathBounds(y);
    P(ctx, b.left - 2, y, 4, 1, '#17303c');
    P(ctx, b.right - 1, y, 4, 1, '#17303c');
    P(ctx, b.left, y, b.right - b.left, 1, (y % 4 < 2) ? '#4a332c' : '#432e29');
  }
  const stoneCols = ['#6b4a36', '#75513a', '#634434', '#7e5a3f', '#70503a', '#86603f'];
  const stoneHi = ['#c9954e', '#bd8a48', '#d4a257', '#b07f44'];
  const stoneSh = ['#4b3329', '#453025', '#50372b'];
  const stoneRng = makeRng(2024);
  const STONE_ROWS = 8;
  const STONES_ACROSS = 9;
  const rowY = (k) => PATH_TOP + (PATH_BOTTOM - PATH_TOP) * Math.pow(k / STONE_ROWS, 1.45);
  for (let row = 0; row < STONE_ROWS; row += 1) {
    const yStart = Math.floor(rowY(row)) + 1;
    const yEnd = Math.floor(rowY(row + 1));
    if (yEnd <= yStart) continue;
    const offset = row % 2 === 0 ? 0 : 0.5;
    for (let col = -1; col <= STONES_ACROSS; col += 1) {
      const u0 = (col + offset) / STONES_ACROSS;
      const u1 = (col + 1 + offset) / STONES_ACROSS;
      if (u1 <= 0 || u0 >= 1) continue;
      const ci = Math.floor(stoneRng() * stoneCols.length);
      const hi = stoneHi[Math.floor(stoneRng() * stoneHi.length)];
      const sh = stoneSh[Math.floor(stoneRng() * stoneSh.length)];
      for (let yy = yStart; yy < yEnd; yy += 1) {
        if (yy >= PATH_BOTTOM) break;
        const b = pathBounds(yy);
        const w = b.right - b.left;
        const L = b.left + u0 * w;
        const R = b.left + u1 * w;
        const left = Math.max(Math.ceil(L) + 1, Math.ceil(b.left) + 2);
        const right = Math.min(Math.ceil(R), Math.floor(b.right) - 2);
        if (right <= left) continue;
        const h = yEnd - yStart;
        let color = stoneCols[ci];
        if (yy === yStart) color = hi;
        else if (yy === yEnd - 1) color = '#3a2926';
        else if (h >= 6 && yy === yEnd - 2) color = sh;
        P(ctx, left, yy, right - left, 1, color);
        // Lit left joint and shaded right joint follow the fan angle.
        if (right - left >= 4 && yy > yStart && yy < yEnd - 1) {
          P(ctx, left, yy, 1, 1, hi);
          P(ctx, right - 1, yy, 1, 1, sh);
        }
      }
      // Occasional crack or pebble, placed in path space.
      if (stoneRng() < 0.28) {
        const cu = u0 + 0.25 + stoneRng() * 0.5;
        const cy = yStart + Math.floor((yEnd - yStart) * (0.3 + stoneRng() * 0.35));
        const b = pathBounds(cy);
        const bx2 = Math.floor(b.left + cu * (b.right - b.left));
        if (cy < yEnd - 1 && bx2 > b.left + 5 && bx2 < b.right - 5) {
          P(ctx, bx2, cy, 1, 2, sh);
          if (stoneRng() < 0.5) P(ctx, bx2 + 1, cy, 2, 1, sh);
        }
      }
    }
  }
  // Grass blades hugging the path edges.
  const edgeRng = makeRng(88);
  for (let y = 156; y < 268; y += 9) {
    const b = pathBounds(y);
    const lx = Math.round(b.left) - 3;
    const rx = Math.round(b.right) + 1;
    P(ctx, lx, y, 1, 3, '#2c646b');
    P(ctx, lx - 1, y + 1, 1, 2, edgeRng() < 0.5 ? '#c9a04a' : '#2c646b');
    P(ctx, rx + 1, y, 1, 3, '#2c646b');
    P(ctx, rx + 2, y + 1, 1, 2, edgeRng() < 0.5 ? '#c9a04a' : '#2c646b');
  }

  drawBench(ctx);
  drawBinBase(ctx);
  drawLamp(ctx);
  drawFlowerBed(ctx);

  // A couple of tiny flowers tucked into the lawn near the left edge.
  for (const [fx, fy, fc] of [[14, 208, '#fff3d6'], [18, 222, '#ffd23f'], [9, 244, '#ff9edb'], [462, 228, '#fff3d6'], [470, 252, '#ffd23f']]) {
    P(ctx, fx, fy, 1, 4, '#2c6468');
    P(ctx, fx - 1, fy - 2, 3, 3, OUT);
    P(ctx, fx, fy - 1, 1, 1, fc);
    P(ctx, fx - 2, fy - 1, 1, 1, fc);
    P(ctx, fx + 2, fy - 1, 1, 1, fc);
    P(ctx, fx, fy - 3, 1, 1, fc);
    P(ctx, fx, fy + 1, 1, 1, fc);
  }

  return canvas;
}

function getBackground() {
  if (!backgroundCache) backgroundCache = buildBackground();
  return backgroundCache;
}

// ---------------------------------------------------------------------------
// Dynamic park extras
// ---------------------------------------------------------------------------

export function drawTinyPigeon(ctx, x, y, time, phase, opts = {}) {
  const bob = Math.round(Math.sin(time * 2.3 + phase));
  ellipse(ctx, x + 1, y + 1, 10, 2, 'rgba(10,8,22,0.40)');
  if (spriteReady(smallPigeonSprite)) {
    // Licensed pixel-art pigeon: "Pigeon (Blue Bird Rework)" by Onno Timmerman
    // (Enquest) & Jordan Irwin (AntumDeluge), CC-BY 4.0, palette-swapped to the
    // dusk colours. Right-facing side view (row 1) at 1x; its three walk frames
    // become a small shuffle in place.
    const col = Math.abs(Math.floor(time * 2.2 + phase)) % 3;
    ctx.drawImage(smallPigeonSprite, col * 32, 32, 32, 32, Math.round(x) - 16, Math.round(y) - 30, 32, 32);
    const hx = x + 7;
    const hy = y - 18 + bob;
    if (opts.helmet) {
      ellipse(ctx, hx, hy - 3, 6, 3, '#17131f');
      ellipse(ctx, hx, hy - 4, 5, 2, '#586b34');
      P(ctx, hx + 3, hy - 4, 5, 1, '#17131f');
      P(ctx, hx - 3, hy - 5, 4, 1, '#7e9650');
      P(ctx, hx - 1, hy - 6, 2, 1, '#586b34');
    }
    if (opts.scarf) {
      P(ctx, hx - 4, hy + 4, 9, 2, '#17131f');
      P(ctx, hx - 3, hy + 4, 7, 1, opts.scarf);
      P(ctx, hx - 7, hy + 5, 5, 2, opts.scarf);
    }
    return;
  }
  // Code-drawn fallback if the sprite failed to load.
  const hb = Math.round(Math.sin(time * 2.3 + phase + 0.7) * 0.8);
  const body = opts.body || '#7d8db3';
  const belly = opts.belly || '#c4c2e8';
  const wing = opts.wing || '#4a5078';
  const head = opts.head || '#7d8db3';
  P(ctx, x - 10, y - 9 + bob, 6, 4, OUT);
  P(ctx, x - 9, y - 8 + bob, 5, 3, wing);
  P(ctx, x - 2, y - 4, 2, 4, '#e0895e');
  P(ctx, x + 4, y - 4, 2, 4, '#e0895e');
  P(ctx, x - 3, y - 1, 3, 1, '#e0895e');
  P(ctx, x + 3, y - 1, 4, 1, '#e0895e');
  ellipse(ctx, x, y - 8 + bob, 8, 6, OUT);
  ellipse(ctx, x, y - 8 + bob, 7, 5, body);
  ellipse(ctx, x + 2, y - 6 + bob, 4, 3, belly);
  ellipse(ctx, x - 2, y - 7 + bob, 4, 3, wing);
  const hx = x + 7;
  const hy = y - 14 + bob + hb;
  ellipse(ctx, hx, hy, 5, 5, OUT);
  ellipse(ctx, hx, hy, 4, 4, head);
  ellipse(ctx, hx + 1, hy + 1, 2, 2, belly);
  P(ctx, hx + 4, hy - 1, 4, 2, '#ffd23f');
  P(ctx, hx + 5, hy + 1, 2, 1, '#c88a24');
  P(ctx, hx + 1, hy - 2, 1, 1, '#17131f');
  if (opts.helmet) {
    ellipse(ctx, hx, hy - 4, 6, 3, '#17131f');
    ellipse(ctx, hx, hy - 5, 5, 2, '#586b34');
    P(ctx, hx + 3, hy - 5, 5, 1, '#17131f');
    P(ctx, hx - 3, hy - 6, 4, 1, '#7e9650');
    P(ctx, hx - 1, hy - 7, 2, 1, '#586b34');
  }
  if (opts.scarf) {
    P(ctx, hx - 4, hy + 4, 9, 2, OUT);
    P(ctx, hx - 3, hy + 4, 7, 1, opts.scarf);
    P(ctx, hx - 7, hy + 5, 5, 2, opts.scarf);
  }
}

const FRIEND_SPOTS = [
  [84, 240],
  [140, 253],
  [332, 248],
  [380, 230],
  [300, 263],
  [406, 257],
];
const FRIEND_LOOKS = [
  {},
  { body: '#8b9cc4', wing: '#555d8c', head: '#8b9cc4' },
  { body: '#9a8ac4', wing: '#5a4d8a', head: '#9a8ac4', belly: '#c9bff0' },
  {},
  { body: '#9a8aa8', wing: '#5a4a66', head: '#9a8aa8', belly: '#d6c8e0' },
  { body: '#6f84b0', wing: '#3f4d7c', head: '#6f84b0' },
];
const ARMY_SPOTS = [
  [100, 168],
  [124, 168],
  [150, 172],
  [330, 166],
  [356, 166],
  [98, 181],
  [408, 181],
  [372, 180],
];

function drawFriends(ctx, count, time) {
  for (let i = 0; i < count; i += 1) {
    const [x, y] = FRIEND_SPOTS[i];
    drawTinyPigeon(ctx, x, y, time, i * 1.7, { ...FRIEND_LOOKS[i], scarf: i === 1 ? '#6fe3c0' : null });
  }
}

function drawArmy(ctx, count, time) {
  for (let i = 0; i < count; i += 1) {
    const [x, y] = ARMY_SPOTS[i];
    drawTinyPigeon(ctx, x, y, time + 0.4, i * 1.1, {
      helmet: true,
      body: '#5f6f98',
      belly: '#aab0d8',
      wing: '#353b62',
      head: '#6577a0',
    });
  }
}

function drawCrumbTrail(ctx, level, time) {
  const count = Math.min(22, 5 + level * 2);
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0 : i / (count - 1);
    const x = 58 + t * 140;
    const y = 252 - 30 * t + Math.sin(t * Math.PI * 2 + 0.4) * 5;
    if (i === count - 1) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + i);
    const s = i % 3 === 0 ? 4 : 3;
    P(ctx, x - 2, y - 1, s + 2, s + 2, 'rgba(8,8,20,0.40)');
    P(ctx, x - Math.floor(s / 2), y - Math.floor(s / 2), s, s, i % 2 ? '#f2c66a' : '#d99a45');
    P(ctx, x - Math.floor(s / 2), y - Math.floor(s / 2), Math.max(1, s - 2), 1, '#fff1a6');
    if (pulse > 0.85) P(ctx, x + 3, y - 4, 1, 1, '#fff1a6');
  }
}

function drawBinOverflow(ctx, level, time) {
  if (level >= 4) ellipse(ctx, 137, 158, 24, 16, 'rgba(255,210,63,0.13)');
  // Baguette poking up to the right.
  for (let i = 0; i < 11; i += 1) {
    const px = 136 + i;
    const py = 160 - Math.round(i * 1.1);
    P(ctx, px, py, 7, 5, OUT);
  }
  for (let i = 0; i < 10; i += 1) {
    const px = 137 + i;
    const py = 160 - Math.round(i * 1.1);
    P(ctx, px, py, 5, 3, i % 3 === 0 ? '#f6ca80' : '#dfa14e');
    P(ctx, px, py, 3, 1, '#ffdf9f');
  }
  P(ctx, 145, 150, 2, 2, '#fff0c4');
  // Round loaf on the left.
  ellipse(ctx, 130, 159, 11, 7, OUT);
  ellipse(ctx, 130, 159, 10, 6, '#d99a4f');
  ellipse(ctx, 128, 157, 6, 3, '#f3c77e');
  P(ctx, 126, 160, 2, 1, '#a96c32');
  P(ctx, 131, 158, 2, 3, '#a96c32');
  P(ctx, 135, 156, 1, 2, '#fbe0ad');
  // Small roll in front.
  ellipse(ctx, 135, 164, 8, 5, OUT);
  ellipse(ctx, 135, 164, 7, 4, '#e6b366');
  ellipse(ctx, 134, 162, 4, 2, '#ffe0a4');
  P(ctx, 138, 164, 2, 2, '#b77c3e');
  if (level >= 2) {
    // Crumbs and slices around the base.
    P(ctx, 118, 193, 8, 4, OUT);
    P(ctx, 119, 193, 6, 3, '#e7b56c');
    P(ctx, 151, 194, 7, 3, OUT);
    P(ctx, 152, 194, 5, 2, '#f1cb8d');
    P(ctx, 153, 195, 2, 1, '#fff0c9');
    P(ctx, 121, 197, 3, 2, '#c98d4b');
    P(ctx, 158, 190, 2, 2, '#e9bb72');
  }
  if (level >= 3) {
    const n = Math.min(6, level);
    for (let i = 0; i < n; i += 1) {
      const a = time * 1.8 + i * 1.3;
      const sx = 136 + Math.cos(a) * (18 + i * 2);
      const sy = 156 + Math.sin(a * 1.3) * (10 + i);
      if (Math.sin(time * 4 + i * 2) > -0.2) star(ctx, sx, sy, i % 2 === 0 ? 2 : 1, i % 3 === 0 ? '#fff8dc' : '#ffd23f');
    }
  }
}

function drawBunting(ctx, time) {
  const left = 42;
  const right = 438;
  const span = right - left;
  const stringY = (x) => {
    const t = (x - left) / span;
    return 58 + Math.sin(clamp(t, 0, 1) * Math.PI) * 25;
  };
  for (let x = left; x <= right; x += 4) {
    P(ctx, x, stringY(x), 4, 1, '#221c33');
    if (x % 24 === 0) P(ctx, x, stringY(x) + 1, 2, 1, '#221c33');
  }
  const colors = ['#ff6b5e', '#ffd23f', '#6fe3c0', '#a78bfa', '#ffc65e'];
  const flags = 10;
  for (let i = 0; i < flags; i += 1) {
    const t = (i + 0.6) / flags;
    const x = left + span * t;
    const y = stringY(x) + 2;
    const c = colors[i % colors.length];
    const sway = Math.round(Math.sin(time * 3 + i * 0.9) * 1.2);
    // Pennant: wide at the string, tapering to a point.
    const rows = [
      [0, 7, 0],
      [1, 5, 1],
      [2, 3, 1],
      [3, 1, 2],
    ];
    for (const [dy, w, inset] of rows) {
      P(ctx, x - 4 + inset + sway * (dy / 3), y + dy - 1, w + 2, 1, '#221c33');
      P(ctx, x - 3 + inset + sway * (dy / 3), y + dy, Math.max(1, w - 2), 1, c);
    }
    P(ctx, x - 2 + Math.round(sway * 0.3), y, 2, 1, '#fff1a6');
  }
  // Tassels on the ends.
  P(ctx, left - 1, 58, 3, 6, '#221c33');
  P(ctx, right - 1, 58, 3, 6, '#221c33');
  P(ctx, left, 64, 2, 4, '#ffd23f');
  P(ctx, right, 64, 2, 4, '#ffd23f');
}

function drawPortal(ctx, time) {
  const cx = 252;
  const cy = 44;
  const bands = [
    [25, '#160f36'],
    [23, '#35196c'],
    [20, '#56269e'],
    [17, '#7c39cb'],
    [14, '#a84fe6'],
    [11, '#d264f4'],
    [8, '#ff8fe6'],
    [5, '#3a1a70'],
    [3, '#160f36'],
  ];
  for (const [r, c] of bands) ellipse(ctx, cx, cy, r, Math.round(r * 0.82), c);
  // Rotating spiral dust.
  for (let i = 0; i < 30; i += 1) {
    const a = time * 1.5 + i * 0.45;
    const r = 4 + i * 0.62;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r * 0.8;
    P(ctx, px, py, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, i % 4 === 0 ? '#ffd23f' : i % 4 === 1 ? '#7bdcff' : '#fff3d6');
  }
  // Stars around the rift.
  const spots = [[208, 20], [222, 60], [294, 22], [310, 58], [344, 30], [364, 56], [190, 48], [280, 70], [332, 72], [418, 22], [450, 44]];
  spots.forEach(([sx, sy], i) => {
    if (Math.sin(time * 2.4 + i * 1.9) > -0.55) {
      star(ctx, sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? '#fff1a6' : i % 3 === 1 ? '#7bdcff' : '#ff9edb');
    }
  });
}

function drawSatellite(ctx, time, level) {
  // A tiny rooftop dish with pulses radiating toward the bread network.
  P(ctx, 341, 84, 2, 10, '#3e365e');
  P(ctx, 336, 78, 13, 6, OUT);
  P(ctx, 337, 79, 11, 4, '#d8d4ec');
  P(ctx, 338, 79, 6, 2, '#fff3d6');
  P(ctx, 345, 77, 3, 2, '#a99bc4');
  P(ctx, 347, 79, 2, 5, '#3e365e');
  const pulses = Math.min(3, 1 + Math.floor(level / 3));
  for (let k = 0; k < pulses; k += 1) {
    const r = 7 + k * 5 + ((time * 8) % 5);
    const alpha = 1 - (r - 7) / 18;
    ctx.globalAlpha = Math.max(0.2, alpha);
    for (let a = -1.05; a <= 0.25; a += 0.16) {
      P(ctx, 350 + Math.cos(a) * r, 77 + Math.sin(a) * r, 2, 2, '#7bdcff');
    }
    ctx.globalAlpha = 1;
  }
}

function drawFallingLeaves(ctx, time) {
  const leaves = [
    [30, 18, 0.4, '#ffd23f', 0.4],
    [152, 14, 1.7, '#e89a3c', 1.1],
    [330, 16, 2.9, '#c88a24', 0.8],
    [430, 13, 4.2, '#ffd23f', 1.6],
    [252, 11, 5.4, '#e89a3c', 2.3],
  ];
  for (const [bx, speed, off, color, phase] of leaves) {
    const y = 132 + ((time * speed * 9 + off * 31) % 138);
    const x = bx + Math.sin(time * 0.9 + phase) * 16;
    const flip = Math.sin(time * 3 + phase) > 0;
    P(ctx, x, y, 3, 2, color);
    P(ctx, x + (flip ? 2 : -2), y + 1, 2, 1, color);
    P(ctx, x, y - 1, 1, 1, '#fff1a6');
  }
}

function drawFarBirds(ctx, time) {
  for (let i = 0; i < 3; i += 1) {
    const x = ((time * 5 + i * 90) % 560) - 40;
    const y = 34 + i * 11 + Math.sin(time * 1.2 + i) * 3;
    const flap = Math.sin(time * 6 + i * 1.7) > 0;
    P(ctx, x, y, 2, 1, 'rgba(12,10,28,0.72)');
    P(ctx, x - 2, y + (flap ? -1 : 1), 2, 1, 'rgba(12,10,28,0.72)');
    P(ctx, x + 2, y + (flap ? -1 : 1), 2, 1, 'rgba(12,10,28,0.72)');
  }
}

function drawButterflies(ctx, time) {
  const bflies = [
    [368, 176, 0.2, '#fff1a6', '#ffd23f'],
    [430, 182, 1.9, '#c9a6ff', '#a78bfa'],
  ];
  for (const [bx, by, phase, wingCol, dark] of bflies) {
    const x = bx + Math.sin(time * 0.9 + phase) * 22;
    const y = by + Math.sin(time * 1.7 + phase) * 9;
    const open = Math.sin(time * 11 + phase) > 0;
    if (open) {
      P(ctx, x - 2, y - 2, 2, 3, wingCol);
      P(ctx, x + 1, y - 2, 2, 3, wingCol);
      P(ctx, x, y - 1, 1, 3, dark);
    } else {
      P(ctx, x - 1, y - 2, 3, 2, wingCol);
      P(ctx, x, y - 1, 1, 2, dark);
    }
  }
}

function drawTapRing(ctx, x, y, time) {
  const rx = 35 + Math.sin(time * 4) * 3;
  const ry = 9 + Math.sin(time * 4) * 1;
  for (let i = 0; i < 22; i += 1) {
    if (i % 2 !== 0) continue;
    const a = (i / 22) * Math.PI * 2 + time * 0.5;
    P(ctx, x + Math.cos(a) * rx, y + 1 + Math.sin(a) * ry, 2, 2, '#ffd23f');
  }
  const bounce = Math.round(Math.sin(time * 5) * 3);
  P(ctx, x, y - 84 + bounce, 2, 8, '#ffd23f');
  P(ctx, x - 4, y - 82 + bounce, 2, 4, '#ffd23f');
  P(ctx, x + 4, y - 82 + bounce, 2, 4, '#ffd23f');
  P(ctx, x - 2, y - 79 + bounce, 2, 2, '#ffd23f');
  P(ctx, x + 2, y - 79 + bounce, 2, 2, '#ffd23f');
}

// ---------------------------------------------------------------------------
// Particles, floaters, golden crumb
// ---------------------------------------------------------------------------

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const fade = p.life < 0.25 ? clamp(p.life / 0.25, 0, 1) : 1;
    ctx.globalAlpha = fade * (p.alpha ?? 1);
    if (p.shape === 'crumb') {
      P(ctx, p.x, p.y, p.size, p.size, p.color);
      P(ctx, p.x, p.y, Math.max(1, p.size - 1), 1, p.highlight || '#fff1a6');
    } else if (p.shape === 'dust') {
      P(ctx, p.x, p.y, p.size, p.size, p.color);
    } else if (p.shape === 'spark') {
      star(ctx, p.x, p.y, p.size >= 3 ? 2 : 1, p.color);
    } else if (p.shape === 'confetti') {
      P(ctx, p.x, p.y, p.w, p.h, p.color);
      P(ctx, p.x, p.y, Math.max(1, p.w - 1), 1, '#fff3d6');
    } else if (p.shape === 'feather') {
      P(ctx, p.x, p.y, 4, 2, p.color);
      P(ctx, p.x + 4, p.y - 1, 2, 2, p.color);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, floaters) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  let currentFont = '';
  for (const f of floaters) {
    const fade = f.life < 0.3 ? clamp(f.life / 0.3, 0, 1) : 1;
    ctx.globalAlpha = fade;
    const size = f.size || 15;
    const font = `700 ${size}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
    if (font !== currentFont) {
      currentFont = font;
      ctx.font = font;
    }
    ctx.lineWidth = Math.max(3, size * 0.28);
    ctx.strokeStyle = '#17131f';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color || '#fff3d6';
    ctx.fillText(f.text, f.x, f.y);
    if (f.sub) {
      const subFont = `700 ${Math.max(10, size - 5)}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
      if (subFont !== currentFont) {
        currentFont = subFont;
        ctx.font = subFont;
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#17131f';
      ctx.strokeText(f.sub, f.x, f.y + size + 1);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText(f.sub, f.x, f.y + size + 1);
    }
  }
  ctx.restore();
}

function drawGoldenToken(ctx, token, time) {
  const { x, y } = token;
  const pulse = 0.5 + 0.5 * Math.sin(time * 6.5);
  ellipse(ctx, x, y, 25 + pulse * 4, 25 + pulse * 4, 'rgba(255,210,63,0.14)');
  ellipse(ctx, x, y, 19 + pulse * 2, 19 + pulse * 2, 'rgba(255,210,63,0.18)');
  for (let i = 0; i < 8; i += 1) {
    const a = time * 1.8 + (i * Math.PI) / 4;
    const r1 = 18;
    const r2 = 23 + (i % 2 === 0 ? pulse * 3 : 0);
    P(ctx, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 2, 2, i % 2 === 0 ? '#fff1a6' : '#ffd23f');
    P(ctx, x + Math.cos(a) * r2, y + Math.sin(a) * r2, 1, 1, '#fff8dc');
  }
  // Sparkly golden crumb.
  ellipse(ctx, x, y + 1, 12, 10, OUT);
  ellipse(ctx, x, y, 11, 9, '#ffd23f');
  ellipse(ctx, x - 2, y - 2, 7, 5, '#fff1a6');
  P(ctx, x + 4, y + 1, 4, 3, '#c88a24');
  P(ctx, x - 7, y + 3, 2, 3, '#c88a24');
  P(ctx, x + 1, y + 5, 3, 1, '#c88a24');
  P(ctx, x - 4, y - 4, 4, 2, '#fff3d6');
  P(ctx, x - 8, y - 7, 2, 2, '#ffd23f');
  P(ctx, x + 7, y - 9, 2, 2, '#ffd23f');
  P(ctx, x + 9, y + 5, 1, 1, '#fff8dc');
  star(ctx, x + 12, y - 12, 2, '#fff3d6');
  star(ctx, x - 14, y + 8, 1, '#fff8dc');
}

// ---------------------------------------------------------------------------
// Scene render
// ---------------------------------------------------------------------------

export function renderScene(ctx, state, stats, runtime, time) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  ctx.drawImage(getBackground(), 0, 0);

  const levels = state.upgrades;
  if (levels.dimension > 0) drawPortal(ctx, time);
  if (levels.network > 0) drawSatellite(ctx, time, levels.network);
  if (levels.park > 0) drawBunting(ctx, time);
  drawFarBirds(ctx, time);
  drawFallingLeaves(ctx, time);
  if (levels.bin > 0) drawBinOverflow(ctx, levels.bin, time);
  if (levels.trail > 0) drawCrumbTrail(ctx, levels.trail, time);
  drawButterflies(ctx, time);
  if (levels.friends > 0) drawFriends(ctx, Math.min(FRIEND_SPOTS.length, levels.friends), time);
  if (levels.army > 0) drawArmy(ctx, Math.min(ARMY_SPOTS.length, 3 + levels.army), time);

  // Screen shake affects foreground elements only.
  const shake = runtime.shake || 0;
  const shx = shake > 0.15 ? Math.round((Math.random() * 2 - 1) * shake) : 0;
  const shy = shake > 0.15 ? Math.round((Math.random() * 2 - 1) * shake * 0.7) : 0;

  ctx.save();
  ctx.translate(shx, shy);
  if (state.peckCount === 0) drawTapRing(ctx, PIGEON_ANCHOR.x, PIGEON_ANCHOR.y, time);
  drawPigeon(ctx, PIGEON_ANCHOR.x, PIGEON_ANCHOR.y, time, {
    stage: runtime.stageIndex,
    peck: runtime.peckP,
    blink: runtime.blink,
    cosmetic: state.activeCosmetic,
  });
  if (runtime.goldenToken) drawGoldenToken(ctx, runtime.goldenToken, time);
  if (runtime.ring && !runtime.reducedMotion) {
    const r = runtime.ring;
    const k = clamp(r.age / r.maxAge, 0, 1);
    const rx = r.rx * (0.35 + 0.65 * k);
    const ry = r.ry * (0.35 + 0.65 * k);
    ctx.globalAlpha = 1 - k;
    for (let i = 0; i < 44; i += 1) {
      const a = (i / 44) * Math.PI * 2;
      P(ctx, r.x + Math.cos(a) * rx, r.y + Math.sin(a) * ry, 2, 2, r.color || '#ffd23f');
    }
    ctx.globalAlpha = 1;
  }
  drawParticles(ctx, runtime.particles || []);
  drawFloaters(ctx, runtime.floaters || []);
  ctx.restore();

  ctx.restore();
}
