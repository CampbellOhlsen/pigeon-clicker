import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NAME_MAX,
  NAME_MESSAGES,
  NAME_MIN,
  generateDeviceToken,
  isCleanName,
  isValidToken,
  nameKey,
  normaliseForFilter,
  validateName,
} from '../worker/names.js';
import {
  SAVE_KEY,
  computeSaveSeal,
  createInitialState,
  normalizeState,
  readSave,
  saveState,
} from '../src/game.js';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

test('names must be 3 to 16 characters', () => {
  assert.equal(NAME_MIN, 3);
  assert.equal(NAME_MAX, 16);
  for (const bad of ['', 'a', 'ab', 'a'.repeat(17), 'x'.repeat(40)]) {
    const result = validateName(bad);
    assert.equal(result.ok, false, `"${bad}" is refused`);
    assert.equal(result.code, 'length');
    assert.equal(result.message, 'Names must be 3 to 16 characters.');
  }
  assert.equal(validateName('abc').ok, true);
  assert.equal(validateName('a'.repeat(16)).ok, true);
  assert.equal(validateName(42).ok, false);
  assert.equal(validateName(null).ok, false);
});

test('names allow only letters, numbers and spaces', () => {
  for (const good of ['Crumb Lord', 'Pigeon42', 'a b', 'The Bread 2nd']) {
    assert.equal(validateName(good).ok, true, `${good} is allowed`);
  }
  for (const bad of ['Crumb_Lord', 'Crumb-Lord', 'Crumb!', 'Crumb?', 'Émile', 'Pigeon🐦', 'Tab\tName', 'Line\nBreak', 'Crumb.Lord']) {
    const result = validateName(bad);
    assert.equal(result.ok, false, `${bad} is refused`);
    assert.ok(['charset', 'spaces'].includes(result.code));
  }
});

test('names refuse leading and trailing spaces', () => {
  for (const bad of [' Crumb', 'Crumb ', ' Crumb Lord ', ' ab']) {
    const result = validateName(bad);
    assert.equal(result.ok, false, `"${bad}" is refused`);
    assert.equal(result.code, 'spaces');
    assert.equal(result.message, 'Remove the space at the start or end.');
  }
  assert.equal(validateName('Crumb  Lord').ok, true, 'a space inside the name is fine');
});

test('duplicate names compare case-insensitively', () => {
  assert.equal(nameKey('Crumb Lord'), nameKey('crumb lord'));
  assert.equal(nameKey('CRUMBLORD'), nameKey('crumblord'));
  assert.notEqual(nameKey('Crumb Lord'), nameKey('Crumb  Lord'));
  assert.equal(NAME_MESSAGES.taken, 'That name is taken. Pick another.');
});

test('bad-word filter normalises case, spaces, punctuation and leetspeak', () => {
  assert.equal(normaliseForFilter('Crumb Lord'), 'crumblord');
  assert.equal(normaliseForFilter('A B-C_D!'), 'abcd');
  assert.equal(normaliseForFilter('0123457@$'), 'oieastas');
  assert.equal(normaliseForFilter('Sh1t'), 'shit');
});

test('leet and punctuation bypasses are refused with the clean message', () => {
  const bypasses = [
    'f.u.c.k',
    'F U C K',
    'f*ck',
    'phuck',
    'sh1t',
    '5h17',
    'sh!t',
    'b1tch',
    'b!tch',
    '@sshole',
    '@ss',
    'a$$',
    'dumb a$$',
    'c*nt',
    'n1gg3r',
    'wh0re',
    'P3NIS',
    'Blow J0b',
    'f4gg0t',
    'tr@nny',
    'r3tard',
    'Fück',
    'D1CKHEAD',
  ];
  for (const name of bypasses) {
    const result = validateName(name);
    assert.equal(result.ok, false, `"${name}" is refused`);
    assert.equal(result.code, 'clean', `"${name}" is refused as a rude word`);
    assert.equal(result.message, 'Pick a cleaner name.');
    assert.equal(isCleanName(name), false);
  }
});

test('clean names pass the filter, including words that only look close', () => {
  const clean = [
    'Crumb Lord',
    'Pigeon42',
    'Classy Pigeon',
    'Grassy Park',
    'Peacock Fan',
    'Cocktail Hour',
    'Hello Pigeon',
    'Michelle',
    'Cassie',
    'Assassin',
    'Dickens',
    'Shiitake',
    'Scunthorpe',
    'Therapist',
    'Spice Pigeon',
    'Raccoon',
    'Shoes',
    'Cucumber',
    'Grape',
    'Nazir',
    'Spigot',
    'Pedometer',
    'Swanky',
    'Bread Baron',
  ];
  for (const name of clean) {
    assert.equal(isCleanName(name), true, `${name} passes the filter`);
    assert.equal(validateName(name).ok, true, `${name} is a valid name`);
  }
});

test('the filter never prints its list in the user-facing rules text', async () => {
  const { NAME_RULES_TEXT } = await import('../worker/names.js');
  assert.ok(NAME_RULES_TEXT.includes('3 to 16 characters'));
  assert.ok(NAME_RULES_TEXT.includes('Letters, numbers and spaces only'));
  assert.ok(NAME_RULES_TEXT.includes('No space at the start or end'));
  for (const name of ['shit', 'fuck', 'bitch', 'asshole', 'nigger', 'faggot']) {
    assert.equal(NAME_RULES_TEXT.toLowerCase().includes(name), false);
  }
});

test('device tokens are random, valid and recognised', () => {
  const a = generateDeviceToken();
  const b = generateDeviceToken();
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.notEqual(a, b);
  assert.equal(isValidToken(a), true);
  assert.equal(isValidToken('short'), false);
  assert.equal(isValidToken('has space in the middle of it'), false);
  assert.equal(isValidToken('a'.repeat(65)), false);
  assert.equal(isValidToken('abc$'.repeat(8)), false);
  assert.equal(isValidToken('A_b-1234567890123456'), true);
});

test('save keeps the player name and device token through a round trip', () => {
  const storage = memoryStorage();
  const state = createInitialState(1_000);
  state.playerName = 'Crumb Lord';
  state.deviceToken = generateDeviceToken();
  state.crumbs = 87;
  assert.equal(saveState(state, storage, 2_000), true);
  const raw = JSON.parse(storage.getItem(SAVE_KEY));
  assert.equal(raw.playerName, 'Crumb Lord');
  assert.equal(raw.deviceToken, state.deviceToken);
  const loaded = readSave(storage, 3_000);
  assert.equal(loaded.status, 'ok');
  assert.equal(loaded.state.playerName, 'Crumb Lord');
  assert.equal(loaded.state.deviceToken, state.deviceToken);
  assert.equal(loaded.state.crumbs, 87);
});

test('old saves without a name or token still load and get empty defaults', () => {
  const legacy = createInitialState(1_000);
  delete legacy.playerName;
  delete legacy.deviceToken;
  const sealed = { ...legacy, _seal: computeSaveSeal(legacy) };
  const loaded = readSave(memoryStorage({ [SAVE_KEY]: JSON.stringify(sealed) }), 2_000);
  assert.equal(loaded.status, 'ok');
  assert.equal(loaded.state.playerName, '');
  assert.equal(loaded.state.deviceToken, '');
});

test('hostile stored names and tokens are dropped on load', () => {
  for (const bad of ['a', 'Bad Name!', ' f u c k ', 'x'.repeat(40), 'sh1t', 12, ['Crumb'], { n: 1 }]) {
    const raw = { ...createInitialState(1_000), playerName: bad, deviceToken: 'not a token' };
    raw._seal = computeSaveSeal(raw);
    const state = normalizeState(raw, 2_000);
    assert.equal(state.playerName, '', `stored name ${JSON.stringify(bad)} is dropped`);
    assert.equal(state.deviceToken, '');
  }
  const goodToken = generateDeviceToken();
  const raw = { ...createInitialState(1_000), playerName: 'Crumb Lord', deviceToken: goodToken };
  raw._seal = computeSaveSeal(raw);
  const loaded = normalizeState(raw, 2_000);
  assert.equal(loaded.playerName, 'Crumb Lord');
  assert.equal(loaded.deviceToken, goodToken);
});
