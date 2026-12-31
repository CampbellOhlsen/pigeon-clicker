// Player-name rules and the clean-name filter.
// Shared by the browser (src/) and the Worker (worker/) so both refuse the
// same names in the same way. No word list is shown in the UI or the reply.

export const NAME_MIN = 3;
export const NAME_MAX = 16;
export const TOKEN_MIN = 16;
export const TOKEN_MAX = 64;
export const NAME_COUNT = 5;
export const NAME_RELEASE_MS = 60 * 24 * 60 * 60 * 1000;

export const NAME_MESSAGES = Object.freeze({
  length: 'Names must be 3 to 16 characters.',
  charset: 'Use only letters, numbers and spaces.',
  spaces: 'Remove the space at the start or end.',
  clean: 'Pick a cleaner name.',
  taken: 'That name is taken. Pick another.',
});

export const NAME_RULES_TEXT =
  '3 to 16 characters. Letters, numbers and spaces only. No space at the start or end. Keep it clean.';

// Leetspeak mapped before matching: 0 to o, 1 to i, 3 to e, 4 to a, 5 to s,
// 7 to t, @ to a, $ to s. Everything that is not a letter after that is dropped.
const LEET = Object.freeze({
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
});

// Compact form: lowercase, leet mapped, spaces and punctuation removed.
export function normaliseForFilter(name) {
  const lower = String(name ?? '').toLowerCase();
  let out = '';
  for (const ch of lower) {
    if (ch >= 'a' && ch <= 'z') out += ch;
    else if (LEET[ch]) out += LEET[ch];
  }
  return out;
}

// Innocent words that contain a blocked fragment. They are removed from the
// compact string before matching, so normal names are not refused.
const INNOCENT = [
  'scunthorpe',
  'shiitake',
  'pussycat',
  'pussywillow',
  'phuket',
  'therapist',
  'therapists',
  'fukuoka',
  'fukushima',
];

// Fragments that are safe to look for anywhere in the compact name.
const BANNED_PARTS = [
  'fuck',
  'fuk',
  'fck',
  'fux',
  'fack',
  'phuck',
  'phuk',
  'fook',
  'motherfuck',
  'fuckface',
  'fuckwit',
  'clusterfuck',
  'shit',
  'shyt',
  'shiz',
  'bullsht',
  'dipshit',
  'horseshit',
  'shithead',
  'shitface',
  'bitch',
  'bich',
  'biatch',
  'beyotch',
  'biotch',
  'btches',
  'btchy',
  'cunt',
  'kunt',
  'cunts',
  'whore',
  'whores',
  'whoring',
  'whorebag',
  'slut',
  'sluts',
  'slutty',
  'slutbag',
  'twat',
  'twats',
  'twatty',
  'piss',
  'pissed',
  'pisser',
  'pissant',
  'turd',
  'turds',
  'bastard',
  'bastards',
  'pussy',
  'pussies',
  'penis',
  'vagina',
  'dildo',
  'hentai',
  'porn',
  'porno',
  'pedophile',
  'paedophile',
  'blowjob',
  'handjob',
  'footjob',
  'rimjob',
  'cumshot',
  'cumslut',
  'cumdump',
  'cumbag',
  'cumface',
  'jizz',
  'nigg',
  'fagg',
  'fagot',
  'fag',
  'dyke',
  'tranny',
  'trannie',
  'shemale',
  'kike',
  'chink',
  'gook',
  'spick',
  'wetback',
  'beaner',
  'raghead',
  'towelhead',
  'coonass',
  'jigaboo',
  'zigaboo',
  'retard',
  'mongoloid',
  'hitler',
  'molest',
  'incest',
  'rapist',
  'dumbass',
  'jackass',
  'smartass',
  'badass',
  'fatass',
  'lardass',
  'hardass',
  'wiseass',
  'dumbasses',
  'jackasses',
  'asshat',
  'asshole',
  'assholes',
  'asswipe',
  'arsehole',
  'arsewipe',
  'bollock',
  'bollocks',
  'tosser',
  'bellend',
  'knobhead',
  'dickhead',
  'dickface',
  'dickwad',
  'dickweed',
  'cocksucker',
  'cocksuck',
  'cockhead',
  'cockface',
  'prickface',
  'spastic',
  'dckhead',
  'dckface',
  'dckwad',
  'cntface',
  'shthead',
  'shtface',
  'shtty',
];

// Short or risky words that only count as the whole compact name or as
// known compounds, so normal words like "class", "grass", "peacock" or
// "hello" stay allowed.
const BANNED_EXACT = new Set([
  'ass',
  'asses',
  'arse',
  'azz',
  'azzhole',
  'dumbazz',
  'jackazz',
  'assface',
  'arseface',
  'dick',
  'dicks',
  'dicko',
  'cock',
  'cocks',
  'cockwomble',
  'cum',
  'cums',
  'rape',
  'raped',
  'rapes',
  'raper',
  'rapers',
  'raping',
  'rapey',
  'spic',
  'spics',
  'spicks',
  'coon',
  'coons',
  'crap',
  'crappy',
  'crapola',
  'crapper',
  'hell',
  'hells',
  'hoe',
  'hoes',
  'prick',
  'pricks',
  'wank',
  'wanker',
  'wankers',
  'wanking',
  'wanky',
  'wankstain',
  'wankface',
  'wankshaft',
  'pedo',
  'paedos',
  'pedos',
  'nazi',
  'nazis',
  'nazism',
  'neonazi',
  'spig',
  'spigs',
  'spiggot',
  'dck',
  'fck',
  'cnt',
  'sht',
  'btch',
  'fack',
  'fux',
  'kunt',
]);

/** True when the name passes the bad-word filter. */
export function isCleanName(name) {
  const compact = normaliseForFilter(name);
  if (!compact) return true;
  if (BANNED_EXACT.has(compact)) return false;
  let scan = compact;
  for (const word of INNOCENT) {
    if (scan.includes(word)) scan = scan.split(word).join('');
  }
  if (!scan) return true;
  if (BANNED_EXACT.has(scan)) return false;
  return !BANNED_PARTS.some((part) => scan.includes(part));
}

/**
 * Check one player name against every rule.
 * Returns { ok: true, name } or { ok: false, code, message }.
 * Codes: length, spaces, charset, clean.
 */
export function validateName(name) {
  if (typeof name !== 'string') return { ok: false, code: 'charset', message: NAME_MESSAGES.charset };
  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    return { ok: false, code: 'length', message: NAME_MESSAGES.length };
  }
  // Run the clean-name filter before the character check, so a punctuation
  // bypass like "f.u.c.k" or a leet form gets the rude-word refusal.
  if (!isCleanName(name)) return { ok: false, code: 'clean', message: NAME_MESSAGES.clean };
  if (name.startsWith(' ') || name.endsWith(' ') || /^\s|\s$/.test(name)) {
    return { ok: false, code: 'spaces', message: NAME_MESSAGES.spaces };
  }
  if (!/^[A-Za-z0-9 ]+$/.test(name)) {
    return { ok: false, code: 'charset', message: NAME_MESSAGES.charset };
  }
  return { ok: true, name };
}

/** Case-insensitive key used for the unique-name check. */
export function nameKey(name) {
  return String(name ?? '').toLowerCase();
}

/** Device token: 16 to 64 letters, digits, hyphen or underscore. */
export function isValidToken(token) {
  return typeof token === 'string' && token.length >= TOKEN_MIN && token.length <= TOKEN_MAX && /^[A-Za-z0-9_-]+$/.test(token);
}

/** Random device token (32 hex characters) made once and saved with the save. */
export function generateDeviceToken(cryptoObj = globalThis.crypto) {
  const bytes = new Uint8Array(16);
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}
