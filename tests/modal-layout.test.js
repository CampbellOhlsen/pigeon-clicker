// Layout checks for modal headings on narrow phones.
//
// These tests read the real CSS from src/style.css and the real modal titles
// from src/main.js, measure text with the advance widths of the bundled
// Pixelify Sans font (measured once at 100px in a browser and stored below),
// and check every modal kicker and heading fits inside its card at 320px and
// 390px wide. They also check the CSS and markup rules that make the heading
// column shrink and wrap, so a long heading can never be clipped or run under
// the close button again.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(root, 'src/style.css'), 'utf8');
const mainJs = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');

// Advance widths of Pixelify Sans 700 at 100px (browser measureText).
// Any character not listed uses the common 60.3 advance.
const FONT_100 = {
  ' ': 20,
  '1': 42.6,
  I: 42.6,
  M: 77.9,
  W: 77.9,
  a: 69.2,
  i: 24.9,
  j: 51.5,
  l: 24.9,
  m: 77.9,
  t: 69.2,
  v: 59.3,
  w: 77.9,
  '.': 24.9,
  ',': 29.3,
  '!': 24.9,
  '?': 60.3,
  '/': 54.8,
  ':': 24.9,
  ';': 29.3,
  '-': 36.7,
  '+': 60,
  '&': 69.2,
  '(': 39.6,
  ')': 39.6,
  '[': 39.6,
  ']': 39.6,
  '%': 87.6,
  '×': 60,
  "'": 29.3,
  '"': 48.6,
};
const FONT_DEFAULT = 60.3;

function textWidth(text, fontSize, letterSpacing = 0) {
  let width = 0;
  for (const ch of String(text)) width += (FONT_100[ch] ?? FONT_DEFAULT) * fontSize / 100;
  return width + letterSpacing * String(text).length;
}

function wrapLines(text, maxWidth, fontSize, letterSpacing = 0) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && textWidth(candidate, fontSize, letterSpacing) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function escapeRe(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function firstRule(block, selector) {
  const m = block.match(new RegExp(escapeRe(selector) + '\\s*\\{([^}]*)\\}'));
  return m ? m[1] : '';
}

function lastRule(block, selector) {
  const re = new RegExp(escapeRe(selector) + '\\s*\\{([^}]*)\\}', 'g');
  let m;
  let last = '';
  while ((m = re.exec(block))) last = m[1];
  return last;
}

function decl(body, prop) {
  const m = body.match(new RegExp('(?:^|[;\\s])' + escapeRe(prop) + '\\s*:\\s*([^;]+)'));
  return m ? m[1].trim() : '';
}

function px(value) {
  const m = String(value).match(/-?[\d.]+/);
  return m ? parseFloat(m[0]) : NaN;
}

function horizontalPadding(value) {
  const parts = String(value).trim().split(/\s+/).map(px);
  if (parts.length === 1) return parts[0];
  if (parts.length === 2 || parts.length === 3) return parts[1];
  return parts[3];
}

function mediaBlock(source, query) {
  const head = `@media ${query} {`;
  const start = source.indexOf(head);
  if (start < 0) return '';
  let depth = 1;
  let i = start + head.length;
  while (i < source.length && depth > 0) {
    const ch = source[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  return source.slice(start + head.length, i - 1);
}

// ---------------------------------------------------------------- markup

function modalHeaders() {
  const found = new Map();
  for (const m of mainJs.matchAll(/modalHeader\(\s*'([^']+)'\s*,\s*'([^']+)'/g)) {
    found.set(m[2], { kicker: m[1], title: m[2] });
  }
  const titlePair = mainJs.match(/const title = mandatory \? '([^']+)' : '([^']+)';/);
  const kickerPair = mainJs.match(/const kicker = mandatory \? '([^']+)' : '([^']+)';/);
  assert.ok(titlePair && kickerPair, 'name card titles and kickers are readable from src/main.js');
  found.set(titlePair[1], { kicker: kickerPair[1], title: titlePair[1] });
  found.set(titlePair[2], { kicker: kickerPair[2], title: titlePair[2] });
  return [...found.values()];
}

// Which header parts each card shows (from src/main.js): icon, close button,
// and the achievement count chip next to the close button.
const MODAL_PARTS = {
  'Pick your player name': { icon: true, close: false, count: false },
  'Change your player name': { icon: true, close: true, count: false },
  Achievements: { icon: false, close: true, count: true },
  'Fly South. Return Stronger.': { icon: true, close: true, count: false },
  Settings: { icon: true, close: true, count: false },
  'Welcome back, pigeon!': { icon: false, close: true, count: false },
};

// ---------------------------------------------------------------- css rules

const base = css.slice(0, css.indexOf('@media'));
const media760 = mediaBlock(css, '(max-width: 760px)');
const media460 = mediaBlock(css, '(max-width: 460px)');
const media350 = mediaBlock(css, '(max-width: 350px)');
const coarse = mediaBlock(css, '(pointer: coarse)');

test('modal header markup keeps the kicker and heading in a shrinkable column', () => {
  const copies = mainJs.match(/class="modal-heading-copy"/g) || [];
  assert.ok(copies.length >= 2, 'both modalHeader() and the name card use .modal-heading-copy');
  assert.match(mainJs, /class="modal-head-right"[\s\S]*class="modal-close"/, 'the close button stays in the header right column');
});

test('modal header CSS lets the heading column shrink and wrap', () => {
  const heading = firstRule(base, '.modal-heading');
  assert.equal(px(decl(heading, 'min-width')), 0, '.modal-heading can shrink (min-width: 0)');
  const copy = firstRule(base, '.modal-heading-copy');
  assert.ok(copy, '.modal-heading-copy rule exists');
  assert.equal(px(decl(copy, 'min-width')), 0, '.modal-heading-copy can shrink (min-width: 0)');

  const h2 = firstRule(base, '.modal-head h2');
  assert.equal(decl(h2, 'overflow-wrap'), 'anywhere', 'headings break rather than clip');
  assert.equal(decl(h2, 'text-wrap'), 'balance', 'headings wrap in balanced lines');
  assert.ok(parseFloat(decl(h2, 'line-height')) >= 1.05, 'heading line height leaves room for the text shadow');

  const kicker = firstRule(base, '.modal-kicker');
  assert.equal(decl(kicker, 'overflow-wrap'), 'anywhere', 'kickers break rather than clip');
  assert.ok(px(decl(kicker, 'margin-bottom')) >= 3, 'the kicker sits clear of the heading');
  assert.ok(parseFloat(decl(kicker, 'line-height')) >= 1.1, 'the kicker line box does not overlap the heading');

  for (const block of [base, media460, media350]) {
    for (const selector of ['.modal-head h2', '.modal-kicker']) {
      assert.doesNotMatch(lastRule(block, selector), /nowrap/, `${selector} never forces a single line in this block`);
    }
  }
});

// ------------------------------------------------------------ width budget

function stylesAt(viewport) {
  const s = {
    backdropPad: horizontalPadding(decl(firstRule(media760, '.modal-backdrop'), 'padding')),
    modalBorder: px(decl(firstRule(base, '.modal'), 'border')),
    modalPadX: horizontalPadding(decl(lastRule(viewport <= 460 ? media460 : base, '.modal'), 'padding')),
    headGap: px(decl(lastRule(viewport <= 460 ? media460 : base, '.modal-head'), 'gap') || decl(firstRule(base, '.modal-head'), 'gap')),
    headingGap: px(decl(lastRule(viewport <= 460 ? media460 : base, '.modal-heading'), 'gap')),
    iconW: px(decl(lastRule(viewport <= 350 ? media350 : media460, '.modal-hero-icon'), 'width')),
    closeW: px(decl(lastRule(coarse, '.modal-close'), 'width')),
    headRightGap: px(decl(firstRule(base, '.modal-head-right'), 'gap')),
    h2: {
      fontSize: px(decl(lastRule(viewport <= 350 ? media350 : media460, '.modal-head h2'), 'font-size')),
      letterSpacing: px(decl(firstRule(base, '.modal-head h2'), 'letter-spacing')),
    },
    kicker: {
      fontSize: px(decl(lastRule(viewport <= 350 ? media350 : media460, '.modal-kicker'), 'font-size')),
      letterSpacing: px(decl(lastRule(viewport <= 350 ? media350 : media460, '.modal-kicker'), 'letter-spacing')),
    },
    count: {
      fontSize: px(decl(lastRule(viewport <= 350 ? media350 : base, '.modal-count'), 'font-size')),
      paddingX: horizontalPadding(decl(lastRule(viewport <= 350 ? media350 : base, '.modal-count'), 'padding')),
      border: px(decl(firstRule(base, '.modal-count'), 'border')),
    },
  };
  for (const [key, value] of Object.entries({
    backdropPad: s.backdropPad,
    modalBorder: s.modalBorder,
    modalPadX: s.modalPadX,
    headGap: s.headGap,
    headingGap: s.headingGap,
    iconW: s.iconW,
    closeW: s.closeW,
    headRightGap: s.headRightGap,
    h2Font: s.h2.fontSize,
    h2Spacing: s.h2.letterSpacing,
    kickerFont: s.kicker.fontSize,
    kickerSpacing: s.kicker.letterSpacing,
    countFont: s.count.fontSize,
    countPadX: s.count.paddingX,
    countBorder: s.count.border,
  })) {
    assert.ok(Number.isFinite(value), `CSS value ${key} is readable for ${viewport}px`);
  }
  return s;
}

function headingBudget(viewport, parts) {
  const s = stylesAt(viewport);
  const content = viewport - 2 * s.backdropPad - 2 * s.modalBorder - 2 * s.modalPadX;
  // Worst case achievement count chip ("13 / 13").
  const countW = parts.count
    ? textWidth('13 / 13', s.count.fontSize, 0) + 2 * s.count.paddingX + 2 * s.count.border
    : 0;
  const rightW = (parts.close ? s.closeW : 0) + (parts.count ? s.headRightGap + countW : 0);
  const copyW = content - (parts.icon ? s.iconW + s.headingGap : 0) - (rightW > 0 ? s.headGap : 0) - rightW;
  return { s, content, rightW, copyW };
}

const headers = modalHeaders();

test('every modal title is covered by the layout check', () => {
  const titles = headers.map((h) => h.title).sort();
  assert.deepEqual(titles, [
    'Achievements',
    'Change your player name',
    'Fly South. Return Stronger.',
    'Pick your player name',
    'Settings',
    'Welcome back, pigeon!',
  ].sort());
  for (const { title } of headers) {
    assert.ok(MODAL_PARTS[title], `layout parts are known for "${title}"`);
  }
});

for (const viewport of [320, 390]) {
  test(`${viewport}px: modal kickers and headings fit inside the card`, () => {
    for (const { title, kicker } of headers) {
      const parts = MODAL_PARTS[title];
      const { s, copyW } = headingBudget(viewport, parts);
      assert.ok(copyW >= 100, `${viewport}px "${title}": the heading column gets ${copyW.toFixed(1)}px`);

      // Kicker (rendered uppercase by CSS).
      const kickerText = kicker.toUpperCase();
      for (const word of kickerText.split(/\s+/)) {
        const w = textWidth(word, s.kicker.fontSize, s.kicker.letterSpacing);
        assert.ok(w <= copyW, `${viewport}px "${title}": kicker word "${word}" (${w.toFixed(1)}px) fits in ${copyW.toFixed(1)}px`);
      }
      const kickerLines = wrapLines(kickerText, copyW, s.kicker.fontSize, s.kicker.letterSpacing);
      assert.ok(kickerLines.length <= 2, `${viewport}px "${title}": kicker takes ${kickerLines.length} line(s)`);

      // Heading: every word must fit with spare room (no clipped letters, no
      // forced mid-word breaks) and the wrapped heading stays inside the card.
      const words = title.split(/\s+/);
      for (const word of words) {
        const w = textWidth(word, s.h2.fontSize, s.h2.letterSpacing);
        assert.ok(w <= copyW * 0.92, `${viewport}px "${title}": heading word "${word}" (${w.toFixed(1)}px) fits in ${copyW.toFixed(1)}px with room to spare`);
      }
      const lines = wrapLines(title, copyW, s.h2.fontSize, s.h2.letterSpacing);
      assert.ok(lines.length <= 3, `${viewport}px "${title}": heading takes ${lines.length} lines`);
      for (const line of lines) {
        const w = textWidth(line, s.h2.fontSize, s.h2.letterSpacing);
        assert.ok(w <= copyW, `${viewport}px "${title}": heading line "${line}" (${w.toFixed(1)}px) fits in ${copyW.toFixed(1)}px`);
      }
    }
  });
}

test('rename card heading wraps cleanly at 320px and 390px', () => {
  for (const viewport of [320, 390]) {
    const parts = MODAL_PARTS['Change your player name'];
    const { s, content, copyW } = headingBudget(viewport, parts);
    const lines = wrapLines('Change your player name', copyW, s.h2.fontSize, s.h2.letterSpacing);
    assert.equal(lines.length, 2, `${viewport}px rename heading uses two lines`);
    for (const line of lines) {
      assert.ok(textWidth(line, s.h2.fontSize, s.h2.letterSpacing) <= copyW, `${viewport}px "${line}" stays inside the card`);
    }
    // The heading column must be narrower than the card by the icon, the
    // close button and their gaps, never overlapping them.
    assert.ok(copyW < content, `${viewport}px heading column (${copyW.toFixed(1)}px) stops before the close button (card content ${content.toFixed(1)}px)`);
  }
});
