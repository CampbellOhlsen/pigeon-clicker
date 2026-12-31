// Pixel icons for upgrades, events, achievements and cosmetics.
// Every icon draws into a 40 x 40 canvas context.

import { OUT, P, ellipse, line, star } from './pixel.js';

const C = {
  gold: '#ffd23f',
  goldL: '#fff1a6',
  goldD: '#c88a24',
  orange: '#f0ad4e',
  orangeD: '#b3722c',
  tan: '#e6b366',
  tanL: '#f7ddb0',
  brown: '#9a5b2f',
  brownD: '#6e3d20',
  red: '#ef5a5a',
  redD: '#b73544',
  teal: '#4fd1c5',
  tealD: '#2b8f9a',
  blue: '#4f8fe8',
  blueD: '#2c5aa8',
  purple: '#8e6be8',
  purpleD: '#5a3bb5',
  pink: '#ff9edb',
  cyan: '#8ff6ff',
  slate: '#cfd6e6',
  slateD: '#8893ad',
  green: '#6dc36d',
  greenD: '#3f8a4c',
  white: '#fff7e6',
};

function rowsFill(ctx, rows, colors) {
  for (let i = 0; i < rows.length; i += 1) {
    const [x, y, w, h] = rows[i];
    P(ctx, x - 1, y - 1, w + 2, h + 2, OUT);
  }
  for (let i = 0; i < rows.length; i += 1) {
    const [x, y, w, h] = rows[i];
    P(ctx, x, y, w, h, colors[Math.min(i, colors.length - 1)]);
  }
}

// ---------------------------------------------------------------------------
// Upgrade icons
// ---------------------------------------------------------------------------

function iconBeak(ctx) {
  P(ctx, 3, 12, 5, 2, C.cyan);
  P(ctx, 2, 20, 5, 2, C.teal);
  P(ctx, 4, 28, 4, 2, C.cyan);
  P(ctx, 12, 11, 12, 3, OUT);
  P(ctx, 10, 14, 19, 4, OUT);
  P(ctx, 12, 18, 24, 5, OUT);
  P(ctx, 15, 23, 21, 4, OUT);
  P(ctx, 20, 27, 13, 3, OUT);
  P(ctx, 13, 12, 9, 2, C.goldL);
  P(ctx, 12, 15, 14, 2, '#ffd66b');
  P(ctx, 14, 17, 17, 3, '#f5a83f');
  P(ctx, 17, 21, 15, 3, '#e8912f');
  P(ctx, 22, 25, 9, 2, '#c97a24');
  P(ctx, 25, 23, 6, 2, '#b06920');
  P(ctx, 15, 13, 5, 1, '#ffffff');
  P(ctx, 17, 16, 4, 1, '#fff7c2');
  P(ctx, 33, 20, 3, 2, '#7a4718');
}

function iconSpeed(ctx) {
  P(ctx, 3, 10, 7, 2, C.cyan);
  P(ctx, 1, 18, 7, 2, C.teal);
  P(ctx, 4, 27, 6, 2, C.cyan);
  const rows = [
    [27, 2, 5, 3],
    [25, 5, 5, 3],
    [23, 8, 6, 3],
    [21, 11, 8, 3],
    [19, 14, 10, 3],
    [25, 17, 6, 3],
    [28, 20, 4, 3],
    [25, 23, 5, 3],
    [23, 26, 5, 3],
    [20, 29, 6, 4],
    [22, 33, 4, 4],
  ];
  rowsFill(ctx, rows, [
    '#fff1a6', '#ffe066', '#ffd23f', '#ffd23f', '#ffc531', '#ffb62e',
    '#f5a53b', '#ef9a32', '#e58c2c', '#d67e25', '#c97220',
  ]);
  P(ctx, 28, 4, 2, 3, '#ffffff');
  P(ctx, 24, 10, 2, 2, '#fff7c2');
}

function iconTrail(ctx) {
  const crumbs = [
    [7, 29, 5, C.tan],
    [14, 24, 3, C.goldL],
    [20, 27, 4, C.orange],
    [26, 21, 3, C.tan],
    [31, 25, 4, C.gold],
    [33, 14, 5, C.tanL],
  ];
  for (const [x, y, s, col] of crumbs) {
    P(ctx, x - 2, y - 2, s + 2, s + 2, OUT);
    P(ctx, x - 1, y - 1, s, s, col);
    P(ctx, x - 1, y - 1, Math.max(1, s - 2), 1, '#fff7e6');
  }
  P(ctx, 10, 19, 2, 2, OUT);
  P(ctx, 10, 19, 1, 1, C.tanL);
  P(ctx, 24, 31, 2, 2, OUT);
  P(ctx, 24, 31, 1, 1, C.tan);
  P(ctx, 37, 24, 2, 2, OUT);
  P(ctx, 37, 24, 1, 1, C.gold);
  star(ctx, 36, 6, 2, C.goldL);
  star(ctx, 4, 12, 1, C.cyan);
}

function iconFriends(ctx) {
  // Back friend.
  ellipse(ctx, 28, 27, 8, 10, OUT);
  ellipse(ctx, 28, 27, 7, 9, '#8fa3c0');
  ellipse(ctx, 30, 29, 4, 6, '#d5deec');
  ellipse(ctx, 27, 21, 6, 6, OUT);
  ellipse(ctx, 27, 21, 5, 5, '#9fb3cf');
  ellipse(ctx, 29, 23, 3, 3, '#d5deec');
  P(ctx, 32, 20, 5, 3, OUT);
  P(ctx, 32, 20, 4, 2, C.orange);
  P(ctx, 33, 22, 3, 1, C.orangeD);
  P(ctx, 28, 19, 2, 2, '#1c1729');
  P(ctx, 28, 19, 1, 1, '#ffffff');
  // Front friend.
  ellipse(ctx, 16, 28, 10, 11, OUT);
  ellipse(ctx, 16, 28, 9, 10, '#6f88b0');
  ellipse(ctx, 18, 30, 5, 6, '#c7d2e4');
  ellipse(ctx, 11, 24, 4, 6, '#415a82');
  ellipse(ctx, 17, 16, 8, 8, OUT);
  ellipse(ctx, 17, 16, 7, 7, '#7d96bd');
  ellipse(ctx, 19, 18, 4, 4, '#c7d2e4');
  P(ctx, 23, 15, 6, 3, OUT);
  P(ctx, 23, 15, 5, 2, C.orange);
  P(ctx, 24, 17, 3, 1, C.orangeD);
  P(ctx, 18, 13, 2, 2, '#1c1729');
  P(ctx, 18, 13, 1, 1, '#ffffff');
  P(ctx, 13, 11, 4, 2, '#8ea8cc');
  // Sparkle between them.
  star(ctx, 33, 7, 2, C.goldL);
  star(ctx, 6, 11, 1, C.cyan);
}

function iconDealer(ctx) {
  // Bread loaf with sunglasses.
  ellipse(ctx, 20, 23, 16, 11, OUT);
  ellipse(ctx, 20, 23, 15, 10, '#d99a4f');
  ellipse(ctx, 18, 19, 10, 5, '#f0c178');
  P(ctx, 8, 27, 24, 2, '#b87a3a');
  P(ctx, 15, 14, 2, 4, '#a8662f');
  P(ctx, 21, 13, 2, 5, '#a8662f');
  P(ctx, 27, 15, 2, 4, '#a8662f');
  // Sunglasses.
  P(ctx, 9, 20, 10, 7, OUT);
  P(ctx, 11, 22, 6, 3, '#3a3552');
  P(ctx, 12, 22, 2, 1, '#b9c9ff');
  P(ctx, 18, 21, 4, 2, OUT);
  P(ctx, 21, 20, 10, 7, OUT);
  P(ctx, 23, 22, 6, 3, '#3a3552');
  P(ctx, 24, 22, 2, 1, '#b9c9ff');
  P(ctx, 7, 21, 3, 2, OUT);
  // Smirk.
  P(ctx, 17, 29, 6, 1, '#7a4a2a');
  P(ctx, 22, 28, 2, 1, '#7a4a2a');
  // Crumbs.
  P(ctx, 3, 31, 4, 3, OUT);
  P(ctx, 4, 31, 3, 2, C.tan);
  P(ctx, 34, 29, 3, 3, OUT);
  P(ctx, 35, 29, 2, 2, C.tanL);
  P(ctx, 31, 35, 2, 2, C.tan);
  star(ctx, 34, 9, 2, C.goldL);
}

function iconBin(ctx) {
  // Baguette and loaf peeking out.
  ellipse(ctx, 13, 11, 8, 5, OUT);
  ellipse(ctx, 13, 11, 7, 4, C.tan);
  ellipse(ctx, 11, 9, 4, 2, C.tanL);
  P(ctx, 25, 3, 5, 13, OUT);
  P(ctx, 26, 4, 3, 11, C.tan);
  P(ctx, 27, 6, 1, 3, '#b87a3a');
  P(ctx, 27, 11, 1, 2, '#b87a3a');
  // Body.
  P(ctx, 8, 15, 24, 22, OUT);
  P(ctx, 10, 17, 20, 18, '#8d9bb5');
  P(ctx, 12, 17, 10, 18, '#aab6cc');
  P(ctx, 24, 17, 2, 18, '#6d7994');
  P(ctx, 29, 17, 1, 18, '#6d7994');
  P(ctx, 10, 22, 20, 2, '#6d7994');
  P(ctx, 10, 30, 20, 2, '#6d7994');
  // Lid and handle.
  P(ctx, 6, 12, 28, 5, OUT);
  P(ctx, 8, 13, 24, 3, '#aab6cc');
  P(ctx, 10, 13, 16, 1, '#d8e0ee');
  P(ctx, 11, 9, 7, 4, OUT);
  P(ctx, 12, 10, 5, 2, '#8d9bb5');
  // Bread spilling over the front.
  ellipse(ctx, 19, 14, 9, 4, OUT);
  ellipse(ctx, 19, 14, 8, 3, '#e6b366');
  ellipse(ctx, 17, 13, 5, 1, '#fbe0ad');
  P(ctx, 31, 10, 3, 3, OUT);
  P(ctx, 32, 10, 2, 2, C.goldL);
}

function armyHead(ctx, cx, cy, r) {
  ellipse(ctx, cx, cy, r + 1, r + 1, OUT);
  ellipse(ctx, cx, cy, r, r, '#6f86a8');
  ellipse(ctx, cx + Math.floor(r / 3), cy + 1, Math.max(2, r - 4), Math.max(2, r - 3), '#c7d2e4');
  // Helmet.
  ellipse(ctx, cx, cy - Math.floor(r * 0.45), r + 2, Math.max(3, r - 3), OUT);
  ellipse(ctx, cx, cy - Math.floor(r * 0.55), r + 1, Math.max(2, r - 4), '#586b34');
  P(ctx, cx - r - 1, cy - Math.floor(r * 0.15), r * 2 + 3, 2, OUT);
  P(ctx, cx - r, cy - Math.floor(r * 0.15), r * 2 + 1, 1, '#3f4d25');
  P(ctx, cx - r + 2, cy - r + 1, Math.max(2, r - 2), 1, '#869e58');
  // Eye and beak.
  P(ctx, cx + Math.floor(r * 0.2), cy, 2, 2, '#1c1729');
  P(ctx, cx + r + 1, cy, Math.max(3, r - 1), 2, OUT);
  P(ctx, cx + r + 1, cy, Math.max(2, r - 2), 1, C.orange);
}

function iconArmy(ctx) {
  armyHead(ctx, 11, 21, 6);
  armyHead(ctx, 29, 20, 6);
  armyHead(ctx, 20, 26, 8);
  star(ctx, 35, 7, 2, C.goldL);
  star(ctx, 5, 9, 1, C.cyan);
}

function iconPark(ctx) {
  // Grass mound.
  ellipse(ctx, 19, 35, 17, 4, OUT);
  ellipse(ctx, 19, 34, 16, 3, '#5f9d58');
  // Trunk.
  P(ctx, 16, 23, 6, 11, OUT);
  P(ctx, 17, 24, 4, 9, '#7a5238');
  P(ctx, 18, 25, 1, 6, '#a57754');
  // Canopy.
  ellipse(ctx, 18, 17, 14, 11, OUT);
  ellipse(ctx, 18, 17, 13, 10, '#3f8a4c');
  ellipse(ctx, 15, 14, 8, 5, '#5fae5c');
  ellipse(ctx, 23, 20, 5, 4, '#2f7040');
  ellipse(ctx, 13, 21, 4, 3, '#4b9a53');
  P(ctx, 10, 11, 4, 2, '#8fd481');
  // Takeover flag.
  P(ctx, 31, 5, 3, 19, OUT);
  P(ctx, 32, 6, 1, 17, '#cfd6e6');
  P(ctx, 33, 6, 6, 6, OUT);
  P(ctx, 34, 7, 4, 4, C.gold);
  P(ctx, 35, 8, 2, 1, C.goldL);
  P(ctx, 30, 23, 5, 3, OUT);
  P(ctx, 31, 23, 3, 2, '#8d9bb5');
  star(ctx, 36, 26, 1, C.goldL);
}

function iconNetwork(ctx) {
  ellipse(ctx, 20, 21, 15, 15, OUT);
  ellipse(ctx, 20, 21, 14, 14, '#3f7fd0');
  ellipse(ctx, 17, 17, 9, 7, '#5fa0e8');
  // Land.
  P(ctx, 11, 16, 5, 4, C.green);
  P(ctx, 13, 20, 6, 4, C.green);
  P(ctx, 21, 13, 6, 4, C.green);
  P(ctx, 26, 19, 4, 6, C.green);
  P(ctx, 18, 26, 5, 3, C.green);
  P(ctx, 25, 16, 3, 3, C.green);
  P(ctx, 12, 17, 2, 1, '#a2e39f');
  P(ctx, 22, 14, 3, 1, '#a2e39f');
  // Orbiting network nodes.
  line(ctx, 8, 9, 32, 11, 'rgba(255,243,196,0.65)');
  line(ctx, 32, 11, 33, 31, 'rgba(255,243,196,0.55)');
  line(ctx, 8, 9, 8, 31, 'rgba(143,246,255,0.5)');
  line(ctx, 8, 31, 33, 31, 'rgba(143,246,255,0.5)');
  for (const [x, y, col] of [[6, 7, C.goldL], [30, 9, C.goldL], [31, 29, C.cyan], [6, 29, C.cyan]]) {
    P(ctx, x, y, 4, 4, OUT);
    P(ctx, x + 1, y + 1, 2, 2, col);
  }
  P(ctx, 19, 20, 3, 3, OUT);
  P(ctx, 20, 20, 1, 1, C.white);
}

function iconDimension(ctx) {
  const cx = 20;
  const cy = 20;
  for (const [r, col] of [[17, OUT], [15, '#35196c'], [13, '#56269e'], [11, '#7c39cb'], [9, '#c95bff'], [6, '#ff8fe6'], [4, '#2a1554']]) {
    ellipse(ctx, cx, cy, r, r, col);
  }
  // Tiny toast floating in the middle.
  P(ctx, 17, 13, 6, 3, OUT);
  P(ctx, 15, 15, 10, 10, OUT);
  P(ctx, 18, 14, 4, 2, '#f0c178');
  P(ctx, 16, 16, 8, 8, C.tan);
  P(ctx, 17, 17, 6, 5, '#fff1c9');
  P(ctx, 19, 19, 2, 2, '#d99a4f');
  // Spiral dust and stars.
  P(ctx, 20, 8, 2, 2, C.goldL);
  P(ctx, 31, 25, 2, 2, C.cyan);
  P(ctx, 9, 25, 2, 2, C.goldL);
  star(ctx, 4, 6, 2, C.goldL);
  star(ctx, 35, 8, 1, C.cyan);
  star(ctx, 34, 34, 2, C.pink);
  star(ctx, 5, 33, 1, C.cyan);
}

// ---------------------------------------------------------------------------
// Event icons
// ---------------------------------------------------------------------------

function iconSandwich(ctx) {
  P(ctx, 5, 27, 29, 7, OUT);
  P(ctx, 6, 26, 27, 5, '#e0a55a');
  P(ctx, 8, 26, 23, 1, '#f6d391');
  // Lettuce.
  P(ctx, 4, 22, 31, 5, OUT);
  P(ctx, 5, 23, 8, 3, C.green);
  P(ctx, 13, 22, 7, 4, '#8be07a');
  P(ctx, 20, 23, 9, 3, '#5bb061');
  P(ctx, 29, 22, 5, 3, C.green);
  // Tomato and cheese.
  P(ctx, 6, 19, 26, 5, OUT);
  P(ctx, 7, 20, 23, 3, C.red);
  P(ctx, 19, 20, 6, 2, C.gold);
  P(ctx, 27, 20, 3, 2, C.goldL);
  P(ctx, 9, 20, 6, 1, '#ff8c8c');
  // Top bun.
  P(ctx, 6, 12, 26, 6, OUT);
  P(ctx, 8, 9, 22, 4, OUT);
  P(ctx, 7, 14, 24, 4, '#eab266');
  P(ctx, 9, 11, 20, 5, '#f0bd78');
  P(ctx, 10, 11, 10, 2, '#ffe2ad');
  P(ctx, 12, 9, 4, 2, '#ffe2ad');
  P(ctx, 26, 12, 3, 2, '#ffe2ad');
  P(ctx, 14, 13, 1, 1, '#fff3d1');
  P(ctx, 20, 12, 1, 1, '#fff3d1');
  P(ctx, 25, 14, 1, 1, '#fff3d1');
  P(ctx, 18, 15, 1, 1, '#c58f4a');
  // Crumbs.
  P(ctx, 2, 34, 4, 2, OUT);
  P(ctx, 3, 34, 3, 1, C.tanL);
  P(ctx, 34, 33, 3, 3, OUT);
  P(ctx, 35, 33, 2, 2, C.tan);
  P(ctx, 31, 37, 2, 1, C.tan);
  star(ctx, 35, 7, 2, C.goldL);
}

function iconGranny(ctx) {
  // Shawl shoulders.
  ellipse(ctx, 20, 35, 14, 8, OUT);
  ellipse(ctx, 20, 35, 13, 7, '#8a63c9');
  P(ctx, 11, 33, 5, 2, '#b596ec');
  P(ctx, 24, 34, 6, 2, '#b596ec');
  P(ctx, 18, 34, 2, 6, '#6a48a8');
  // Bun and hair.
  ellipse(ctx, 20, 5, 6, 4, OUT);
  ellipse(ctx, 20, 5, 5, 3, '#d7d9e4');
  P(ctx, 18, 4, 3, 1, '#f4f5fa');
  ellipse(ctx, 20, 15, 11, 11, OUT);
  ellipse(ctx, 11, 15, 4, 7, OUT);
  ellipse(ctx, 29, 15, 4, 7, OUT);
  P(ctx, 10, 11, 9, 4, '#d7d9e4');
  P(ctx, 21, 11, 9, 4, '#d7d9e4');
  P(ctx, 12, 8, 6, 4, '#e9ebf2');
  P(ctx, 22, 8, 6, 4, '#e9ebf2');
  ellipse(ctx, 20, 15, 10, 10, '#f4c8a4');
  ellipse(ctx, 17, 11, 5, 3, '#fbe0c6');
  // Curls.
  P(ctx, 9, 16, 3, 5, '#d7d9e4');
  P(ctx, 28, 16, 3, 5, '#d7d9e4');
  P(ctx, 10, 13, 3, 2, '#eef0f6');
  P(ctx, 27, 13, 3, 2, '#eef0f6');
  // Glasses.
  P(ctx, 11, 14, 9, 6, OUT);
  P(ctx, 13, 16, 5, 2, '#bfe8f5');
  P(ctx, 20, 14, 9, 6, OUT);
  P(ctx, 22, 16, 5, 2, '#bfe8f5');
  P(ctx, 19, 16, 2, 2, OUT);
  P(ctx, 14, 16, 2, 1, '#ffffff');
  P(ctx, 23, 16, 2, 1, '#ffffff');
  // Cheeks and smile.
  P(ctx, 12, 21, 3, 2, '#f39a9a');
  P(ctx, 25, 21, 3, 2, '#f39a9a');
  P(ctx, 16, 22, 8, 3, '#a85656');
  P(ctx, 17, 22, 6, 1, '#fff7e6');
  P(ctx, 18, 24, 4, 1, '#fff7e6');
  // A crumb of kindness.
  P(ctx, 33, 29, 4, 4, OUT);
  P(ctx, 34, 30, 2, 2, C.tanL);
  star(ctx, 33, 8, 2, C.pink);
}

function iconBroom(ctx) {
  // Anger mark.
  P(ctx, 30, 4, 3, 2, '#ff5d5d');
  P(ctx, 34, 4, 2, 2, '#ff5d5d');
  P(ctx, 31, 7, 2, 2, '#ff5d5d');
  P(ctx, 34, 8, 2, 2, '#ff5d5d');
  P(ctx, 28, 9, 3, 2, '#ff5d5d');
  P(ctx, 33, 10, 2, 2, '#ff5d5d');
  P(ctx, 36, 4, 2, 2, '#ff5d5d');
  // Handle.
  line(ctx, 31, 8, 15, 27, OUT, 5);
  line(ctx, 31, 8, 15, 27, '#c98a52', 3);
  line(ctx, 30, 8, 16, 26, '#e3ad75', 1);
  // Binding.
  P(ctx, 10, 24, 11, 7, OUT);
  P(ctx, 12, 25, 7, 5, '#8d9bb5');
  P(ctx, 13, 25, 5, 1, C.slate);
  P(ctx, 13, 29, 5, 1, '#6d7994');
  // Bristles.
  P(ctx, 3, 29, 20, 10, OUT);
  P(ctx, 5, 30, 16, 8, '#e8b95e');
  P(ctx, 6, 30, 2, 8, '#c98f3e');
  P(ctx, 10, 30, 2, 8, '#f6d488');
  P(ctx, 14, 30, 2, 8, '#c98f3e');
  P(ctx, 18, 30, 2, 8, '#f6d488');
  P(ctx, 7, 34, 12, 1, '#9d6a2d');
  P(ctx, 2, 35, 4, 3, OUT);
  P(ctx, 19, 35, 4, 3, OUT);
}

function iconTruck(ctx) {
  // Cargo box.
  P(ctx, 4, 11, 25, 19, OUT);
  P(ctx, 6, 13, 21, 15, '#f1e2c4');
  P(ctx, 8, 15, 17, 11, '#d9b98a');
  ellipse(ctx, 16, 20, 6, 4, OUT);
  ellipse(ctx, 16, 20, 5, 3, '#e6a655');
  P(ctx, 13, 19, 4, 1, '#ffe0a4');
  P(ctx, 9, 13, 15, 1, '#fff7e6');
  // Cab.
  P(ctx, 28, 17, 10, 13, OUT);
  P(ctx, 29, 19, 8, 9, C.blue);
  P(ctx, 30, 19, 5, 5, '#bfe8f5');
  P(ctx, 31, 20, 3, 3, '#e9fbff');
  P(ctx, 36, 20, 1, 7, C.blueD);
  P(ctx, 33, 25, 2, 1, C.blueD);
  P(ctx, 28, 16, 9, 2, C.blueD);
  // Bumper.
  P(ctx, 4, 29, 35, 3, OUT);
  P(ctx, 6, 29, 31, 2, C.slate);
  // Wheels.
  for (const wx of [12, 32]) {
    ellipse(ctx, wx, 31, 5, 5, OUT);
    ellipse(ctx, wx, 31, 3, 3, '#8d9bb5');
    ellipse(ctx, wx, 31, 1, 1, '#3a3552');
  }
  // Speed lines and sparkle.
  P(ctx, 0, 15, 4, 2, C.cyan);
  P(ctx, 0, 22, 4, 2, C.teal);
  star(ctx, 36, 9, 2, C.goldL);
}

function iconGull(ctx) {
  // Outspread wings.
  P(ctx, 2, 10, 8, 4, OUT);
  P(ctx, 8, 13, 11, 5, OUT);
  P(ctx, 4, 7, 7, 4, OUT);
  P(ctx, 3, 10, 5, 2, C.white);
  P(ctx, 5, 8, 4, 2, C.white);
  P(ctx, 9, 14, 9, 3, '#e3e8ef');
  P(ctx, 2, 10, 4, 2, '#5a6580');
  P(ctx, 31, 10, 8, 4, OUT);
  P(ctx, 22, 13, 11, 5, OUT);
  P(ctx, 30, 7, 7, 4, OUT);
  P(ctx, 33, 10, 5, 2, C.white);
  P(ctx, 32, 8, 4, 2, C.white);
  P(ctx, 23, 14, 9, 3, '#e3e8ef');
  P(ctx, 35, 10, 4, 2, '#5a6580');
  // Tail and feet.
  P(ctx, 17, 28, 7, 5, OUT);
  P(ctx, 18, 28, 5, 4, '#dfe5ee');
  P(ctx, 17, 31, 2, 5, C.orange);
  P(ctx, 22, 31, 2, 5, C.orange);
  // Body.
  ellipse(ctx, 20, 23, 9, 8, OUT);
  ellipse(ctx, 20, 23, 8, 7, C.white);
  ellipse(ctx, 20, 25, 5, 4, '#dfe5ee');
  // Head.
  ellipse(ctx, 20, 15, 7, 7, OUT);
  ellipse(ctx, 20, 15, 6, 6, C.white);
  // Beak.
  P(ctx, 25, 14, 6, 3, OUT);
  P(ctx, 26, 14, 5, 2, '#ffb13d');
  P(ctx, 27, 16, 3, 1, C.orangeD);
  // Angry eyebrow and eye.
  P(ctx, 17, 12, 6, 2, '#3a3552');
  P(ctx, 19, 14, 4, 2, '#fff7e6');
  P(ctx, 21, 14, 2, 2, '#1c1729');
  P(ctx, 22, 12, 3, 1, '#3a3552');
  star(ctx, 33, 4, 2, C.cyan);
}

function iconGolden(ctx) {
  ellipse(ctx, 20, 21, 14, 12, OUT);
  ellipse(ctx, 20, 20, 13, 11, C.gold);
  ellipse(ctx, 17, 17, 8, 5, C.goldL);
  P(ctx, 25, 22, 5, 3, '#e0a52e');
  P(ctx, 11, 24, 3, 3, '#e0a52e');
  P(ctx, 22, 27, 5, 1, '#e0a52e');
  P(ctx, 14, 15, 6, 2, '#ffffff');
  P(ctx, 28, 16, 2, 2, '#fff7c2');
  star(ctx, 32, 8, 3, C.goldL);
  star(ctx, 7, 9, 2, '#ffe36e');
  star(ctx, 33, 32, 2, '#fff7c2');
  P(ctx, 5, 28, 2, 2, C.gold);
  P(ctx, 36, 21, 2, 2, C.gold);
}

function iconFeather(ctx) {
  for (let i = 0; i < 24; i += 1) {
    const t = i / 23;
    const x = Math.round(8 + t * 25);
    const y = Math.round(33 - t * 27);
    const half = Math.round(Math.sin(Math.PI * t) * 6 + 1);
    P(ctx, x - half - 1, y - 2, half * 2 + 3, 5, OUT);
    P(ctx, x - half, y - 1, half * 2 + 1, 3, t < 0.5 ? '#59e0d0' : '#3bb8c9');
    P(ctx, x, y - 1, 1, 3, C.white);
    if (i % 4 === 0) P(ctx, x + 1, y - 2, Math.max(1, half - 1), 1, '#b8fff4');
    if (i % 5 === 1) P(ctx, x - half + 1, y + 1, Math.max(1, half - 1), 1, '#2b8f9a');
  }
  // Notch in the vane.
  P(ctx, 26, 9, 4, 4, 'rgba(0,0,0,0)');
  // Golden quill tip.
  P(ctx, 3, 33, 7, 3, OUT);
  P(ctx, 4, 33, 6, 2, C.gold);
  P(ctx, 8, 35, 4, 2, OUT);
  P(ctx, 9, 35, 3, 1, C.gold);
  star(ctx, 32, 7, 2, C.goldL);
  star(ctx, 6, 17, 1, C.cyan);
}

// ---------------------------------------------------------------------------
// Achievement-only icons
// ---------------------------------------------------------------------------

function iconCrumbs(ctx) {
  const pile = [
    [9, 30, 7, C.tan],
    [18, 29, 8, '#f0c57e'],
    [27, 30, 6, '#d99a4f'],
    [13, 24, 6, '#f6d391'],
    [22, 23, 7, C.tan],
    [29, 25, 4, '#f6d391'],
    [18, 18, 6, '#ffd98f'],
  ];
  for (const [x, y, s, col] of pile) {
    P(ctx, x - 1, y - 1, s + 2, s + 2, OUT);
    P(ctx, x, y, s, s, col);
    P(ctx, x, y, Math.max(1, s - 2), 1, '#fff3d1');
    P(ctx, x + s - 2, y + s - 1, 2, 1, '#b87a3a');
  }
  P(ctx, 4, 34, 31, 3, OUT);
  P(ctx, 5, 34, 29, 2, '#c99c6a');
  star(ctx, 32, 9, 2, C.goldL);
  star(ctx, 7, 12, 1, C.cyan);
}

function iconMenace(ctx) {
  // Body and wing.
  ellipse(ctx, 18, 27, 12, 12, OUT);
  ellipse(ctx, 18, 27, 11, 11, '#6d87ae');
  ellipse(ctx, 20, 29, 6, 6, '#c8d4e6');
  ellipse(ctx, 13, 25, 5, 6, '#415a82');
  ellipse(ctx, 10, 25, 3, 5, '#8a6fe0');
  P(ctx, 9, 24, 2, 4, '#49c4a1');
  // Scruffy tuft.
  P(ctx, 15, 8, 4, 4, OUT);
  P(ctx, 15, 9, 3, 3, '#6d87ae');
  P(ctx, 19, 6, 3, 5, OUT);
  P(ctx, 19, 7, 2, 4, '#6d87ae');
  // Head.
  ellipse(ctx, 23, 17, 10, 10, OUT);
  ellipse(ctx, 23, 17, 9, 9, '#7b94bb');
  ellipse(ctx, 25, 20, 5, 5, '#c8d4e6');
  // Angry brow and eye.
  P(ctx, 20, 12, 9, 3, '#221c33');
  P(ctx, 23, 15, 6, 3, '#fff7e6');
  P(ctx, 26, 15, 2, 2, '#1c1729');
  P(ctx, 30, 13, 2, 3, '#221c33');
  // Beak.
  P(ctx, 31, 18, 6, 4, OUT);
  P(ctx, 32, 19, 4, 2, C.orange);
  P(ctx, 32, 21, 4, 2, OUT);
  P(ctx, 32, 21, 3, 1, C.orangeD);
  // Anger symbol.
  P(ctx, 31, 4, 3, 2, '#ff5d5d');
  P(ctx, 35, 4, 2, 2, '#ff5d5d');
  P(ctx, 32, 7, 2, 2, '#ff5d5d');
  P(ctx, 35, 8, 2, 2, '#ff5d5d');
  P(ctx, 29, 9, 3, 2, '#ff5d5d');
  P(ctx, 34, 10, 2, 2, '#ff5d5d');
}

function iconBaron(ctx) {
  // Money bag.
  ellipse(ctx, 20, 26, 14, 12, OUT);
  ellipse(ctx, 20, 26, 13, 11, '#d9b26a');
  ellipse(ctx, 16, 22, 7, 4, '#f0d192');
  P(ctx, 10, 29, 20, 2, '#b78f4e');
  // Tied neck.
  P(ctx, 14, 12, 13, 6, OUT);
  P(ctx, 15, 13, 11, 4, '#c29a52');
  P(ctx, 11, 15, 18, 3, OUT);
  P(ctx, 12, 16, 8, 2, C.red);
  P(ctx, 21, 16, 5, 2, C.redD);
  P(ctx, 17, 8, 7, 5, OUT);
  P(ctx, 18, 9, 5, 4, '#e0bb74');
  P(ctx, 19, 9, 2, 1, '#fbe6b8');
  // Bread emblem.
  ellipse(ctx, 20, 26, 7, 5, OUT);
  ellipse(ctx, 20, 26, 6, 4, '#f6d391');
  P(ctx, 17, 25, 5, 1, '#c58f4a');
  P(ctx, 22, 24, 1, 4, '#c58f4a');
  P(ctx, 19, 22, 2, 1, '#f6d391');
  // Coins.
  for (const [x, y] of [[8, 35], [32, 35]]) {
    ellipse(ctx, x, y, 4, 2, OUT);
    ellipse(ctx, x, y - 1, 3, 1, C.gold);
    P(ctx, x - 1, y - 1, 2, 1, C.goldL);
  }
  star(ctx, 34, 8, 2, C.goldL);
}

function iconFedora(ctx) {
  for (let i = 0; i <= 10; i += 1) {
    const w = 15 + i;
    const x = 22 - Math.floor(w / 2) + Math.round(i * 0.25);
    const y = 5 + i;
    P(ctx, x - 1, y, w + 2, 1, OUT);
    P(ctx, x, y, w, 1, '#342d43');
    if (i < 7) P(ctx, x + 2, y, 2, 1, '#4c435e');
    if (i === 0) P(ctx, x + 3, y, w - 6, 1, '#3f374f');
    if (i >= 7 && i <= 9) {
      P(ctx, x, y, w, 1, '#d94f57');
      P(ctx, x + 2, y, Math.max(3, w - 10), 1, '#f07076');
    }
  }
  P(ctx, 4, 15, 33, 5, OUT);
  P(ctx, 6, 16, 29, 3, '#2c2739');
  P(ctx, 9, 16, 19, 1, '#4b425d');
  P(ctx, 34, 13, 4, 4, OUT);
  P(ctx, 35, 14, 2, 2, '#3b334c');
  // Tiny bread pin.
  P(ctx, 24, 13, 4, 4, OUT);
  P(ctx, 25, 14, 2, 2, C.gold);
  star(ctx, 35, 7, 1, C.goldL);
}

function iconBillionaire(ctx) {
  // Stacked gold bars.
  for (const [x, y, w] of [[3, 27, 16], [20, 27, 16], [11, 20, 18]]) {
    P(ctx, x - 1, y - 1, w + 2, 9, OUT);
    P(ctx, x, y, w, 7, C.gold);
    P(ctx, x + 1, y, w - 2, 1, C.goldL);
    P(ctx, x + 2, y + 5, w - 4, 1, C.goldD);
    P(ctx, x + 5, y + 2, 4, 2, C.goldL);
  }
  // Diamond.
  P(ctx, 17, 3, 6, 4, OUT);
  P(ctx, 13, 7, 14, 5, OUT);
  P(ctx, 16, 12, 8, 6, OUT);
  P(ctx, 18, 18, 4, 4, OUT);
  P(ctx, 18, 4, 4, 3, '#e9feff');
  P(ctx, 14, 8, 12, 3, C.cyan);
  P(ctx, 16, 8, 5, 3, '#ffffff');
  P(ctx, 16, 12, 8, 5, C.teal);
  P(ctx, 18, 17, 4, 3, C.tealD);
  P(ctx, 21, 12, 2, 3, C.tealD);
  star(ctx, 32, 8, 2, C.goldL);
  star(ctx, 6, 12, 1, C.cyan);
  star(ctx, 34, 19, 1, '#fff7c2');
}

function iconArrow(ctx) {
  const outRows = [[18, 5, 4, 5], [15, 9, 10, 4], [12, 12, 16, 4], [9, 15, 22, 4], [16, 19, 8, 15]];
  for (const [x, y, w, h] of outRows) P(ctx, x - 1, y - 1, w + 2, h + 2, OUT);
  P(ctx, 19, 6, 2, 5, C.goldL);
  P(ctx, 16, 10, 8, 3, '#ffe066');
  P(ctx, 13, 13, 14, 2, C.gold);
  P(ctx, 10, 16, 20, 2, C.gold);
  P(ctx, 17, 19, 6, 14, C.gold);
  P(ctx, 17, 19, 2, 13, C.goldL);
  P(ctx, 21, 20, 2, 13, C.goldD);
  star(ctx, 31, 9, 2, C.cyan);
  star(ctx, 8, 25, 2, '#ffe36e');
  star(ctx, 32, 29, 1, '#fff7c2');
}

function iconCity(ctx) {
  // Ground.
  P(ctx, 2, 35, 37, 3, OUT);
  P(ctx, 3, 35, 35, 1, '#6d7994');
  // Left tower.
  P(ctx, 4, 23, 10, 12, OUT);
  P(ctx, 5, 24, 8, 11, C.blue);
  P(ctx, 7, 15, 6, 8, OUT);
  P(ctx, 8, 16, 4, 7, '#6fa8f0');
  P(ctx, 6, 27, 2, 2, '#ffe4a1');
  P(ctx, 10, 27, 2, 2, '#ffe4a1');
  P(ctx, 6, 31, 2, 2, '#ffe4a1');
  P(ctx, 10, 31, 2, 2, '#2c5aa8');
  // Middle tower with flag.
  P(ctx, 15, 17, 11, 18, OUT);
  P(ctx, 16, 18, 9, 17, C.purple);
  P(ctx, 18, 13, 5, 5, OUT);
  P(ctx, 19, 14, 3, 4, C.purple);
  P(ctx, 18, 22, 2, 2, '#ffe4a1');
  P(ctx, 22, 22, 2, 2, '#ffe4a1');
  P(ctx, 18, 27, 2, 2, '#ffe4a1');
  P(ctx, 22, 27, 2, 2, '#3a2470');
  P(ctx, 19, 5, 3, 9, OUT);
  P(ctx, 20, 6, 1, 7, C.slate);
  P(ctx, 22, 6, 8, 5, OUT);
  P(ctx, 23, 7, 6, 3, C.red);
  P(ctx, 24, 7, 3, 1, '#ff9c9c');
  // Right tower.
  P(ctx, 27, 21, 10, 14, OUT);
  P(ctx, 28, 22, 8, 13, C.teal);
  P(ctx, 30, 26, 2, 2, C.tealD);
  P(ctx, 33, 30, 2, 2, C.tealD);
  P(ctx, 30, 30, 2, 2, '#fff1a6');
  P(ctx, 30, 17, 4, 5, OUT);
  P(ctx, 31, 18, 2, 4, C.teal);
  star(ctx, 35, 10, 2, C.goldL);
  star(ctx, 7, 9, 1, C.cyan);
}

// ---------------------------------------------------------------------------
// Cosmetic icons
// ---------------------------------------------------------------------------

function iconScarf(ctx) {
  P(ctx, 4, 14, 32, 11, OUT);
  P(ctx, 5, 15, 30, 8, '#e2464f');
  P(ctx, 7, 15, 20, 2, '#ff8a86');
  P(ctx, 5, 21, 30, 2, '#b12d3b');
  P(ctx, 9, 12, 20, 4, OUT);
  P(ctx, 10, 13, 18, 2, '#ef5a63');
  P(ctx, 11, 13, 9, 1, '#ffb3b0');
  P(ctx, 14, 17, 2, 5, '#b12d3b');
  P(ctx, 6, 24, 12, 13, OUT);
  P(ctx, 8, 25, 8, 11, '#e2464f');
  P(ctx, 9, 25, 2, 10, '#ff8a86');
  P(ctx, 8, 34, 8, 2, '#b12d3b');
  P(ctx, 13, 27, 3, 7, '#c9353f');
  for (let i = 0; i < 4; i += 1) {
    P(ctx, 7 + i * 3, 37, 2, 2, C.gold);
  }
  star(ctx, 33, 9, 2, C.goldL);
}

function iconDiamond(ctx) {
  // Chain links on both sides.
  P(ctx, 1, 12, 10, 4, OUT);
  P(ctx, 2, 13, 9, 2, '#7bdcff');
  P(ctx, 29, 12, 10, 4, OUT);
  P(ctx, 29, 13, 9, 2, '#7bdcff');
  for (const x of [5, 34]) {
    P(ctx, x - 1, 10, 4, 8, OUT);
    P(ctx, x, 11, 2, 6, '#e6fbff');
  }
  // Diamond.
  P(ctx, 17, 4, 6, 3, OUT);
  P(ctx, 12, 7, 16, 5, OUT);
  P(ctx, 15, 12, 10, 7, OUT);
  P(ctx, 18, 19, 4, 5, OUT);
  P(ctx, 19, 24, 2, 2, OUT);
  P(ctx, 18, 5, 4, 2, '#e9feff');
  P(ctx, 13, 8, 14, 3, C.cyan);
  P(ctx, 15, 8, 7, 3, '#ffffff');
  P(ctx, 16, 12, 8, 6, C.teal);
  P(ctx, 18, 18, 4, 5, C.tealD);
  P(ctx, 19, 23, 2, 2, '#1f6f7c');
  P(ctx, 22, 12, 2, 3, C.tealD);
  P(ctx, 16, 14, 2, 3, '#b8fbff');
  star(ctx, 33, 27, 2, C.goldL);
  star(ctx, 6, 29, 2, C.cyan);
  star(ctx, 31, 5, 1, '#ffffff');
}

function iconHalo(ctx) {
  const cx = 20;
  const cy = 20;
  for (let i = 0; i < 36; i += 1) {
    const a = (i / 36) * Math.PI * 2;
    const x = cx + Math.cos(a) * 13;
    const y = cy + Math.sin(a) * 6;
    P(ctx, x - 2, y - 2, 5, 5, OUT);
    P(ctx, x - 1, y - 1, 3, 3, C.gold);
    if (Math.sin(a) < -0.2) P(ctx, x - 1, y - 1, 2, 1, C.goldL);
  }
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const x = cx + Math.cos(a) * 13;
    const y = cy + Math.sin(a) * 6;
    P(ctx, Math.round(x), Math.round(y), 1, 1, C.gold);
    P(ctx, Math.round(x) + 1, Math.round(y) + 1, 1, 1, C.gold);
    P(ctx, Math.round(x) - 1, Math.round(y) + 1, 1, 1, C.gold);
    P(ctx, Math.round(x) - 1, Math.round(y), 1, 1, '#ffe066');
    P(ctx, Math.round(x), Math.round(y) - 1, 1, 1, '#ffe066');
  }
  // Make the hole see-through again.
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    ctx.clearRect(Math.round(cx + Math.cos(a) * 9) - 1, Math.round(cy + Math.sin(a) * 3.5) - 1, 3, 3);
  }
  ctx.clearRect(cx - 7, cy - 2, 15, 5);
  star(ctx, 5, 8, 2, C.goldL);
  star(ctx, 34, 10, 2, '#fff7c2');
  star(ctx, 34, 31, 1, C.cyan);
  star(ctx, 6, 31, 1, '#ffe36e');
}

function iconAura(ctx) {
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2;
    P(ctx, 20 + Math.cos(a) * 14, 20 + Math.sin(a) * 8, 2, 2, i % 2 ? '#5a4a8a' : '#ffd23f');
  }
  // Big center star.
  P(ctx, 14, 19, 13, 3, OUT);
  P(ctx, 19, 13, 3, 15, OUT);
  P(ctx, 16, 17, 9, 7, OUT);
  P(ctx, 15, 20, 11, 1, C.gold);
  P(ctx, 20, 14, 1, 13, C.gold);
  P(ctx, 17, 18, 7, 5, C.gold);
  P(ctx, 20, 14, 1, 5, C.goldL);
  P(ctx, 17, 18, 3, 3, C.goldL);
  P(ctx, 20, 20, 1, 1, '#ffffff');
  star(ctx, 33, 9, 2, C.cyan);
  star(ctx, 7, 10, 2, C.pink);
  star(ctx, 34, 31, 2, '#fff7c2');
  star(ctx, 6, 31, 1, '#a5ffb0');
  star(ctx, 36, 20, 1, C.goldL);
}

// ---------------------------------------------------------------------------
// Icon registries
// ---------------------------------------------------------------------------

const ICONS = {
  beak: iconBeak,
  speed: iconSpeed,
  trail: iconTrail,
  friends: iconFriends,
  dealer: iconDealer,
  bin: iconBin,
  army: iconArmy,
  park: iconPark,
  network: iconNetwork,
  dimension: iconDimension,
  sandwich: iconSandwich,
  granny: iconGranny,
  broom: iconBroom,
  truck: iconTruck,
  gull: iconGull,
  golden: iconGolden,
  feather: iconFeather,
  crumbs: iconCrumbs,
  menace: iconMenace,
  baron: iconBaron,
  fedora: iconFedora,
  billionaire: iconBillionaire,
  arrow: iconArrow,
  city: iconCity,
  scarf: iconScarf,
  diamond: iconDiamond,
  halo: iconHalo,
  aura: iconAura,
};

export function drawPixelIcon(ctx, id) {
  ctx.save();
  ctx.clearRect(0, 0, 40, 40);
  ctx.imageSmoothingEnabled = false;
  const fn = ICONS[id];
  if (fn) fn(ctx);
  ctx.restore();
}

export function drawUpgradeIcon(ctx, id) {
  drawPixelIcon(ctx, id);
}

export function drawEventIcon(ctx, id) {
  drawPixelIcon(ctx, id);
}

export function drawAchievementIcon(ctx, id) {
  drawPixelIcon(ctx, id);
}

export function drawCosmeticIcon(ctx, id) {
  drawPixelIcon(ctx, id);
}

export function makeIconCanvas(id, size = 40) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  if (size !== 40) ctx.scale(size / 40, size / 40);
  ctx.clearRect(0, 0, 40, 40);
  const fn = ICONS[id];
  if (fn) fn(ctx);
  ctx.restore();
  return canvas;
}
