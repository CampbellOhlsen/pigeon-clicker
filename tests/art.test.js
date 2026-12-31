import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(path.join(ROOT, p));

function pngInfo(file) {
  const b = read(file);
  assert.equal(b.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${file} is a PNG`);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), bytes: b.length };
}

function sha256(file) {
  return createHash('sha256').update(read(file)).digest('hex');
}

test('licensed art source sheets are the unchanged originals', () => {
  const bird = 'assets/art/source/rmazanek-bird_v001_blue_and_yellow.png';
  const pigeon = 'assets/art/source/antumdeluge-pigeon.png';
  assert.equal(
    sha256(bird),
    'a33f9c6e6daeb6580386c0341655b8c8b880e742ca61ccb0d9bf5c11ade050b7',
    'Bird source sheet (rmazanek / inmenus, CC0 1.0) is unchanged'
  );
  assert.equal(read(bird).length, 18727);
  assert.equal(
    sha256(pigeon),
    'fd0f43089a24cbaef92112ddf590c8e928632e6b61d72930980b5e6c34fcc0b7',
    'Pigeon source sheet (AntumDeluge, CC-BY 4.0) is unchanged'
  );
  assert.equal(read(pigeon).length, 1201);
});

test('hero and small pigeon sprites have the expected pixel-exact sizes', () => {
  for (const file of ['hero-pigeon-dusk.png', 'hero-pigeon-fed.png', 'hero-pigeon-cosmic.png']) {
    const info = pngInfo(`assets/art/${file}`);
    assert.equal(info.width, 96, `${file} holds 3 cells of 32 px`);
    assert.equal(info.height, 32, `${file} holds the right-facing side-view row`);
  }
  const small = pngInfo('assets/art/small-pigeon-dusk.png');
  assert.equal(small.width, 96);
  assert.equal(small.height, 128);
});

test('art sprites are wired into the game and credited', () => {
  const art = read('src/art.js').toString();
  for (const file of [
    'hero-pigeon-dusk.png',
    'hero-pigeon-fed.png',
    'hero-pigeon-cosmic.png',
    'small-pigeon-dusk.png',
  ]) {
    assert.ok(art.includes(`../assets/art/${file}?url`), `src/art.js imports ${file}`);
  }
  assert.ok(art.includes('preloadPigeonArt'), 'sprites are preloaded before the first render');
  assert.ok(art.includes('spriteReady'), 'sprite drawing has a readiness check');

  const script = read('scripts/recolor-art.mjs').toString();
  assert.ok(script.includes("PIGEON_SRC = path.join(SRC, 'antumdeluge-pigeon.png')"), 'hero and small sprites come from the AntumDeluge sheet');
  assert.ok(script.includes('PIGEON_HERO_ROW = 1'), 'hero sprite crops the right-facing side-view row');

  const credits = read('CREDITS.md').toString();
  for (const needle of [
    'rmazanek',
    'inmenus',
    'AntumDeluge',
    'Onno Timmerman (Enquest)',
    'CC0 1.0',
    'CC-BY 4.0',
    'https://opengameart.org/content/bird-2',
    'https://opengameart.org/content/pigeon-blue-bird-rework',
    'palette swap',
    'scripts/recolor-art.mjs',
  ]) {
    assert.ok(credits.includes(needle), `CREDITS.md mentions ${needle}`);
  }

  const main = read('src/main.js').toString();
  assert.ok(main.includes('rmazanek') && main.includes('AntumDeluge'), 'in-game credit names the artists');
  assert.ok(main.includes('preloadPigeonArt'), 'main waits for the sprites before init');
});
