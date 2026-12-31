// Build the licensed pixel-art sprites used by PIGEON CLICKER.
//
// Sources (unchanged bytes, kept in assets/art/source/):
//   - "Bird" by rmazanek / inmenus, CC0 1.0
//     https://opengameart.org/content/bird-2
//     Source file: bird_v001_blue_and_yellow.png (528x256, 11x8 cells of 48x32)
//   - "Pigeon (Blue Bird Rework)" by Onno Timmerman (Enquest) & Jordan Irwin (AntumDeluge),
//     CC-BY 4.0. https://opengameart.org/content/pigeon-blue-bird-rework
//     Source file: pigeon.png (96x128, 3x4 cells of 32x32)
//
// This script does only these changes:
//   1. Crop the Bird sheet to its Idle Stand (row 2) and Idle Peck (row 3) rows.
//   2. Swap its colours to the game's late-dusk, UI-matched palette.
//   3. Swap the Pigeon sheet's colours to the same late-dusk palette.
// No pixel is moved, scaled or redrawn. The 2x upscale for the hero pigeon happens
// at draw time with image smoothing off (pixel-exact).
//
// Run: node scripts/recolor-art.mjs

import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'assets/art/source');
const OUT = path.join(ROOT, 'assets/art');

function decodePNG(file) {
  const b = fs.readFileSync(file);
  let p = 8;
  let w = 0;
  let h = 0;
  let depth = 0;
  let ct = 0;
  let pal = null;
  let trns = null;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p);
    const type = b.toString('ascii', p + 4, p + 8);
    const d = b.subarray(p + 8, p + 8 + len);
    p += 12 + len;
    if (type === 'IHDR') {
      w = d.readUInt32BE(0);
      h = d.readUInt32BE(4);
      depth = d[8];
      ct = d[9];
    } else if (type === 'PLTE') pal = d;
    else if (type === 'tRNS') trns = d;
    else if (type === 'IDAT') idat.push(d);
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 3 ? 1 : ct === 0 ? 1 : 0;
  if (!bpp || depth !== 8) throw new Error(`Unsupported PNG (${ct}/${depth})`);
  const stride = w * bpp;
  const out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  let q = 0;
  for (let y = 0; y < h; y += 1) {
    const f = raw[q];
    q += 1;
    const row = Buffer.from(raw.subarray(q, q + stride));
    q += stride;
    for (let x = 0; x < stride; x += 1) {
      const a = x >= bpp ? row[x - bpp] : 0;
      const bb = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      if (f === 1) row[x] = (row[x] + a) & 255;
      else if (f === 2) row[x] = (row[x] + bb) & 255;
      else if (f === 3) row[x] = (row[x] + ((a + bb) >> 1)) & 255;
      else if (f === 4) {
        const pa = Math.abs(bb - c);
        const pb = Math.abs(a - c);
        const pc = Math.abs(a + bb - 2 * c);
        row[x] = (row[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? bb : c)) & 255;
      }
    }
    for (let x = 0; x < w; x += 1) {
      const o = (y * w + x) * 4;
      if (ct === 6) {
        out[o] = row[x * 4];
        out[o + 1] = row[x * 4 + 1];
        out[o + 2] = row[x * 4 + 2];
        out[o + 3] = row[x * 4 + 3];
      } else if (ct === 2) {
        out[o] = row[x * 3];
        out[o + 1] = row[x * 3 + 1];
        out[o + 2] = row[x * 3 + 2];
        out[o + 3] = 255;
      } else if (ct === 3) {
        const i = row[x];
        out[o] = pal ? pal[i * 3] : 0;
        out[o + 1] = pal ? pal[i * 3 + 1] : 0;
        out[o + 2] = pal ? pal[i * 3 + 2] : 0;
        out[o + 3] = trns && i < trns.length ? trns[i] : 255;
      } else {
        out[o] = out[o + 1] = out[o + 2] = row[x];
        out[o + 3] = 255;
      }
    }
    prev = row;
  }
  return { w, h, data: out };
}

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const x of buf) c = CRC_TABLE[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, c]);
}

function encodePNG(w, h, data) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * (w * 4 + 1)] = 0;
    data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function hex(r, g, b) {
  return [r, g, b];
}

// ---------------------------------------------------------------------------
// Hero pigeon: Bird by rmazanek / inmenus (CC0 1.0)
// ---------------------------------------------------------------------------

const BIRD_SRC = path.join(SRC, 'rmazanek-bird_v001_blue_and_yellow.png');
const BIRD_CELL = 48;
const BIRD_ROWS = [2, 3]; // Idle Stand, Idle Peck

const BIRD_PALETTES = {
  // Late-dusk street colour: grey-blue body, lavender shadows and belly,
  // UI gold rim on the wing streaks, warm gold beak and feet.
  dusk: {
    '91,110,225': hex(108, 124, 168), // body: grey-blue
    '99,155,255': hex(150, 168, 208), // body light: crisp grey-blue highlight
    '63,84,210': hex(74, 74, 120), // body shade: lavender-navy
    '251,242,54': hex(255, 210, 63), // wing streaks: UI gold rim light
    '255,247,81': hex(255, 241, 166), // streak highlight: UI gold light
    '235,182,33': hex(154, 140, 210), // breast: lavender
    '238,195,154': hex(240, 184, 92), // beak and feet: warm gold
    '217,160,102': hex(184, 122, 40), // beak and feet shade: gold dark
    '172,50,50': hex(124, 58, 88), // beak interior: plum
    '0,0,0': hex(23, 19, 31), // eye and darkest lines: UI ink
    '255,255,255': hex(255, 243, 214), // eye: UI cream highlight
  },
  // Well-fed and above: a richer blue-grey with a brighter lavender breast.
  fed: {
    '91,110,225': hex(108, 132, 184),
    '99,155,255': hex(166, 190, 232),
    '63,84,210': hex(60, 58, 104),
    '251,242,54': hex(255, 210, 63),
    '255,247,81': hex(255, 241, 166),
    '235,182,33': hex(180, 168, 232),
    '238,195,154': hex(255, 190, 95),
    '217,160,102': hex(198, 138, 50),
    '172,50,50': hex(140, 56, 106),
    '0,0,0': hex(23, 19, 31),
    '255,255,255': hex(255, 243, 214),
  },
  // Intergalactic Bread Emperor: the existing cosmic palette language.
  cosmic: {
    '91,110,225': hex(78, 76, 176),
    '99,155,255': hex(119, 117, 230),
    '63,84,210': hex(43, 42, 106),
    '251,242,54': hex(255, 210, 63),
    '255,247,81': hex(255, 241, 166),
    '235,182,33': hex(185, 181, 255),
    '238,195,154': hex(255, 211, 107),
    '217,160,102': hex(176, 122, 45),
    '172,50,50': hex(180, 77, 224),
    '0,0,0': hex(19, 15, 45),
    '255,255,255': hex(230, 251, 255),
  },
};

function swapPixels(img, map) {
  const out = Buffer.from(img.data);
  const cache = new Map();
  let unknown = 0;
  for (let i = 0; i < out.length; i += 4) {
    if (out[i + 3] === 0) continue;
    const key = `${out[i]},${out[i + 1]},${out[i + 2]}`;
    let target = cache.get(key);
    if (target === undefined) {
      const hexKey = map[key];
      if (hexKey) target = hexKey;
      else if (map.__greyRamp && out[i] === out[i + 1] && out[i + 1] === out[i + 2]) target = map.__greyRamp(out[i]);
      else {
        unknown += 1;
        target = null;
      }
      cache.set(key, target);
    }
    if (target) {
      out[i] = target[0];
      out[i + 1] = target[1];
      out[i + 2] = target[2];
    }
  }
  return { img: { w: img.w, h: img.h, data: out }, unknown };
}

function buildHero() {
  const bird = decodePNG(BIRD_SRC);
  for (const [name, map] of Object.entries(BIRD_PALETTES)) {
    const swapped = swapPixels(bird, map);
    if (swapped.unknown) throw new Error(`Unmapped Bird colours (${name}): ${swapped.unknown}`);
    const srcImg = swapped.img;
    const cw = BIRD_CELL;
    const ch = 32;
    const cols = 11;
    const rows = BIRD_ROWS.length;
    const w = cw * cols;
    const h = ch * rows;
    const out = Buffer.alloc(w * h * 4);
    for (let r = 0; r < rows; r += 1) {
      for (let y = 0; y < ch; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const so = ((BIRD_ROWS[r] * ch + y) * srcImg.w + x) * 4;
          const d = ((r * ch + y) * w + x) * 4;
          out[d] = srcImg.data[so];
          out[d + 1] = srcImg.data[so + 1];
          out[d + 2] = srcImg.data[so + 2];
          out[d + 3] = srcImg.data[so + 3];
        }
      }
    }
    const file = path.join(OUT, `hero-pigeon-${name}.png`);
    fs.writeFileSync(file, encodePNG(w, h, out));
    console.log('wrote', path.relative(ROOT, file), w, h, fs.statSync(file).size, 'bytes');
  }
}

// Eye centres (cell pixels) for the overlay anchors (sunglasses, crowns, hats,
// halo and blink). The cream eye pixels are unique to the eye in the Bird sheet.
function buildHeroEyeTable() {
  const bird = decodePNG(BIRD_SRC);
  const cw = BIRD_CELL;
  const ch = 32;
  const table = [];
  for (let r = 0; r < BIRD_ROWS.length; r += 1) {
    const row = [];
    for (let c = 0; c < 11; c += 1) {
      let sx = 0;
      let sy = 0;
      let n = 0;
      for (let y = 0; y < ch; y += 1) {
        for (let x = 0; x < cw; x += 1) {
          const o = ((BIRD_ROWS[r] * ch + y) * bird.w + c * cw + x) * 4;
          if (bird.data[o + 3] > 0 && bird.data[o] === 255 && bird.data[o + 1] === 255 && bird.data[o + 2] === 255) {
            sx += x;
            sy += y;
            n += 1;
          }
        }
      }
      row.push(n ? [Number(((sx / n) + 0.5).toFixed(2)), Number(((sy / n) + 0.5).toFixed(2))] : null);
    }
    table.push(row);
  }
  console.log('HERO_EYE =', JSON.stringify(table));
}

// ---------------------------------------------------------------------------
// Small pigeons: Pigeon (Blue Bird Rework) by AntumDeluge (CC-BY 4.0)
// ---------------------------------------------------------------------------

const PIGEON_SRC = path.join(SRC, 'antumdeluge-pigeon.png');

// Blue-grey ramp for the grey pixels, lavender for the purple, teal-mint for the
// green neck, warm gold for the beak, feet and the gold rim light.
const PIGEON_MAP = {
  '221,221,221': hex(201, 211, 234),
  '196,196,196': hex(168, 180, 210),
  '179,179,179': hex(142, 153, 189),
  '162,162,162': hex(128, 139, 177),
  '159,159,159': hex(124, 134, 172),
  '156,156,156': hex(120, 129, 168),
  '150,150,150': hex(112, 121, 160),
  '142,142,142': hex(104, 112, 152),
  '133,133,133': hex(92, 98, 140),
  '130,130,130': hex(88, 94, 136),
  '128,128,128': hex(86, 92, 134),
  '127,127,127': hex(84, 90, 132),
  '113,113,113': hex(72, 76, 118),
  '111,111,111': hex(70, 74, 116),
  '97,97,97': hex(58, 58, 98),
  '85,85,85': hex(48, 46, 84),
  '128,115,147': hex(154, 136, 226), // purple-grey wing bar
  '111,97,130': hex(112, 96, 184),
  '11,173,125': hex(111, 227, 192), // neck: UI mint
  '12,196,142': hex(152, 240, 214),
  '10,156,113': hex(88, 185, 168),
  '221,115,62': hex(255, 178, 90), // feet and beak
  '198,115,62': hex(224, 138, 46),
  '198,80,51': hex(255, 107, 94), // UI coral
  '170,43,43': hex(226, 70, 79), // UI red
  '125,50,32': hex(110, 61, 32), // UI brown
  '85,49,27': hex(74, 42, 26),
  '26,26,26': hex(23, 19, 31),
  '0,0,0': hex(23, 19, 31),
  '176,176,176': hex(150, 161, 197),
  '255,255,255': hex(255, 243, 214),
};

function greyRamp(v) {
  // Any grey not listed above: map its brightness onto the dusk blue-grey ramp.
  const t = Math.max(0, Math.min(1, (v - 60) / 165));
  const a = [48, 46, 84];
  const b = [201, 211, 234];
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
}

function buildSmall() {
  const pigeon = decodePNG(PIGEON_SRC);
  const map = { ...PIGEON_MAP, __greyRamp: greyRamp };
  const swapped = swapPixels(pigeon, map);
  if (swapped.unknown) throw new Error(`Unmapped Pigeon colours: ${swapped.unknown}`);
  const file = path.join(OUT, 'small-pigeon-dusk.png');
  fs.writeFileSync(file, encodePNG(pigeon.w, pigeon.h, swapped.img.data));
  console.log('wrote', path.relative(ROOT, file), pigeon.w, pigeon.h, fs.statSync(file).size, 'bytes');
}

fs.mkdirSync(OUT, { recursive: true });
buildHero();
buildHeroEyeTable();
buildSmall();
