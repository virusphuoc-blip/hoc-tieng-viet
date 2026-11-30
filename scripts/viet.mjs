// Vietnamese syllable tools shared by the data scripts:
// parse a syllable (onset, rime, tone), check that it is a well-formed Vietnamese syllable with the tone mark
// on the right vowel, and make an approximate English respelling ("xin chào" -> "seen chow", Northern standard).

const TONE_MARKS = { '\u0301': 'sac', '\u0300': 'huyen', '\u0309': 'hoi', '\u0303': 'nga', '\u0323': 'nang' };
const MARK_OF = Object.fromEntries(Object.entries(TONE_MARKS).map(([m, t]) => [t, m]));
const ONSETS = ['ngh', 'ng', 'gh', 'gi', 'kh', 'nh', 'ph', 'th', 'tr', 'ch', 'qu', 'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'x'];
const VOWELS = 'aăâeêioôơuưy';
const CODAS = ['ng', 'nh', 'ch', 'm', 'n', 'p', 't', 'c'];
const STOPS = ['p', 't', 'c', 'ch'];

/** Splits off the tone mark: "chào" -> { base: "chao", tone: "huyen", markAt: 2 } (index of the marked vowel). */
export function splitTone(syl) {
  let tone = 'ngang';
  let base = '';
  let markAt = -1;
  for (const ch of syl.normalize('NFD')) {
    if (TONE_MARKS[ch]) {
      if (tone !== 'ngang') return null; // two tone marks
      tone = TONE_MARKS[ch];
      markAt = [...base.normalize('NFC')].length - 1;
    } else base += ch;
  }
  return { base: base.normalize('NFC'), tone, markAt };
}

/** Onset / rime split of a toneless lower-case syllable, or null when it is not Vietnamese. */
export function parseBase(base) {
  let onset = '';
  for (const o of ONSETS) if (base.startsWith(o)) { onset = o; break; }
  let rime = base.slice(onset.length);
  // "gì", "gìn": the i of gi is also the vowel
  if (onset === 'gi' && (rime === '' || !VOWELS.includes(rime[0]))) rime = 'i' + rime;
  if (onset === 'qu' && rime === '') return null;
  if (!rime) return null;
  let i = 0;
  while (i < rime.length && VOWELS.includes(rime[i])) i++;
  let vowels = rime.slice(0, i);
  const coda = rime.slice(i);
  if (onset === 'gi' && vowels[0] === 'ê') vowels = 'i' + vowels; // giêng = gi + iêng
  if (!vowels) return null;
  if (coda && !CODAS.includes(coda)) return null;
  return { onset, rime, vowels, coda };
}

// Every Vietnamese vowel cluster (with an optional medial o/u) and the codas it may take.
// '' = open syllable; 'NC' = nasal + stop codas (m n ng p t c); 'NH' = nh/ch only.
const CLUSTERS = {
  a: ['', 'm', 'n', 'ng', 'nh', 'p', 't', 'c', 'ch'], ă: ['m', 'n', 'ng', 'p', 't', 'c'], â: ['m', 'n', 'ng', 'p', 't', 'c'],
  e: ['', 'm', 'n', 'ng', 'p', 't', 'c'], ê: ['', 'm', 'n', 'nh', 'p', 't', 'ch'], i: ['', 'm', 'n', 'nh', 'p', 't', 'ch'],
  y: [''], o: ['', 'm', 'n', 'ng', 'p', 't', 'c'], ô: ['', 'm', 'n', 'ng', 'p', 't', 'c'], ơ: ['', 'm', 'n', 'p', 't'],
  u: ['', 'm', 'n', 'ng', 'p', 't', 'c'], ư: ['', 'n', 'ng', 't', 'c'],
  ai: [''], ao: [''], au: [''], ay: [''], âu: [''], ây: [''], eo: [''], êu: [''], ia: [''], iu: [''], oi: [''], ôi: [''], ơi: [''],
  ua: [''], ui: [''], ưa: [''], ưi: [''], ưu: [''], iê: ['m', 'n', 'ng', 'p', 't', 'c'], yê: ['m', 'n', 'ng', 't'], ya: [''],
  uô: ['m', 'n', 'ng', 't', 'c'], ươ: ['m', 'n', 'ng', 'p', 't', 'c'], iêu: [''], yêu: [''], uôi: [''], ươi: [''], ươu: [''],
  oa: ['', 'm', 'n', 'ng', 'nh', 'p', 't', 'c', 'ch'], oă: ['m', 'n', 'ng', 't', 'c'], oe: ['', 'n', 't'], uâ: ['n', 'ng', 't'],
  uê: ['', 'nh', 'ch'], uy: ['', 'n', 'nh', 't', 'ch'], uơ: [''], oai: [''], oay: [''], uây: [''], uyê: ['n', 't'], uya: [''], uyu: [''], oo: ['ng', 'c'],
};

/** The vowel that should carry the tone mark (index into the rime), modern style: hòa, khỏe, thủy. */
function toneVowel(rime, vowels, coda) {
  const v = [...vowels];
  const hat = v.findLastIndex((c) => 'ăâêôơư'.includes(c));
  if (hat >= 0) return hat;
  if (v.length === 1) return 0;
  if (coda) return v.length - 1;
  if (v.length === 3) return 1;
  if (['oa', 'oe', 'uy'].includes(vowels)) return 1;
  return 0;
}

/** Problems with one syllable (empty array = fine). */
export function syllableErrors(raw) {
  const errs = [];
  const syl = raw.toLowerCase();
  const t = splitTone(syl);
  if (!t) return ['two tone marks'];
  const p = parseBase(t.base);
  if (!p) return [`"${raw}" is not a Vietnamese syllable`];
  const { onset, rime, vowels, coda } = p;
  const codas = onset === 'qu' && vowels[0] === 'y' ? CLUSTERS['u' + vowels] : CLUSTERS[vowels]; // quýt, quynh = q + uy
  if (!codas) errs.push(`unknown vowel cluster "${vowels}" in "${raw}"`);
  else if (!codas.includes(coda)) errs.push(`"${vowels}" cannot end in "${coda || '(nothing)'}" in "${raw}"`);
  if (STOPS.includes(coda) && !['sac', 'nang'].includes(t.tone)) errs.push(`"${raw}" ends in -${coda} so it needs sắc or nặng`);
  const front = 'ieêy'.includes(rime[0]);
  if (['c', 'g', 'ng'].includes(onset) && front) errs.push(`"${raw}": "${onset}" is not written before ${rime[0]} (use ${onset === 'c' ? 'k' : onset + 'h'})`);
  if (['k', 'gh', 'ngh'].includes(onset) && !front) errs.push(`"${raw}": "${onset}" is only written before i, e, ê, y`);
  if (t.tone !== 'ngang') {
    const off = [...t.base].length - [...rime].length; // rime starts after the onset
    const at = t.markAt - off;
    const want = toneVowel(rime, vowels, coda);
    const eitherStyle = !coda && ['oa', 'oe', 'uy'].includes(vowels) && (at === 0 || at === 1); // hòa / hoà
    const giE = onset === 'gi' && vowels.startsWith('iê') && rime[0] === 'ê' && at === 0; // giếng
    if (at !== want && !eitherStyle && !giE) {
      errs.push(`"${raw}": tone mark should be on "${[...vowels][want]}"`);
    }
  }
  return errs;
}

/** Splits a phrase into syllables (letters only). */
export const syllables = (text) => (text.toLowerCase().normalize('NFC').match(/[\p{L}]+/gu) ?? []);

const ONSET_SAY = {
  b: 'b', c: 'k', k: 'k', qu: 'kw', ch: 'ch', d: 'z', đ: 'd', g: 'g', gh: 'g', gi: 'z', h: 'h', kh: 'kh', l: 'l', m: 'm', n: 'n',
  ng: 'ng', ngh: 'ng', nh: 'ny', p: 'p', ph: 'f', r: 'z', s: 's', t: 't', th: 'th', tr: 'ch', v: 'v', x: 's', '': '',
};
// open-syllable vowels and diphthongs
const OPEN_SAY = {
  a: 'ah', e: 'eh', ê: 'ay', i: 'ee', y: 'ee', o: 'aw', ô: 'oh', ơ: 'er', u: 'oo', ư: 'eu',
  ai: 'ai', ao: 'ow', au: 'ow', ay: 'ai', âu: 'oh', ây: 'ay', eo: 'eh-oo', êu: 'ay-oo', ia: 'ee-uh', ya: 'ee-uh', iu: 'ew',
  oi: 'oy', ôi: 'oy', ơi: 'er-ee', ua: 'oo-uh', ui: 'oo-ee', ưa: 'eu-uh', ưi: 'eu-ee', ưu: 'eu-oo', iêu: 'ee-oo', yêu: 'ee-oo',
  uôi: 'oo-oy', ươi: 'eu-ee', ươu: 'eu-oo', oa: 'wah', oe: 'weh', uê: 'way', uy: 'wee', uơ: 'wer', oai: 'wai', oay: 'wai',
  uây: 'way', uya: 'wee-uh', uyu: 'wee-oo',
};
// vowel before a final consonant
const CLOSED_SAY = {
  a: 'ah', ă: 'a', â: 'uh', e: 'e', ê: 'ay', i: 'ee', o: 'aw', ô: 'oh', ơ: 'er', u: 'oo', ư: 'eu', iê: 'ee-uh', yê: 'ee-uh',
  uô: 'oo-uh', ươ: 'eu-uh', oa: 'wah', oă: 'wa', oe: 'weh', uâ: 'wuh', uê: 'way', uy: 'wee', uyê: 'wee-uh', oo: 'aw',
};
const CODA_SAY = { m: 'm', n: 'n', ng: 'ng', p: 'p', t: 't', c: 'k' };

function rimeSay(vowels, coda) {
  if (!coda) return OPEN_SAY[vowels] ?? vowels;
  if (coda === 'nh' || coda === 'ch') {
    const end = coda === 'nh' ? 'ng' : 'k';
    if (vowels === 'a' || vowels === 'oa') return (vowels === 'oa' ? 'w' : '') + 'ai' + end; // anh ~ "aing", sách ~ "saik"
    if (vowels === 'i' || vowels === 'uy') return (vowels === 'uy' ? 'w' : '') + 'i' + end; // inh ~ "ing", thích ~ "thick"
    return (CLOSED_SAY[vowels] ?? vowels) + end;
  }
  if ((vowels === 'i' || vowels === 'uy') && ['m', 'n', 'p', 't'].includes(coda)) return (vowels === 'uy' ? 'w' : '') + 'ee' + CODA_SAY[coda];
  return (CLOSED_SAY[vowels] ?? vowels) + CODA_SAY[coda];
}

/** Approximate English respelling of one syllable. */
export function saySyllable(raw) {
  const t = splitTone(raw.toLowerCase());
  const p = t && parseBase(t.base);
  if (!p) return raw;
  let on = ONSET_SAY[p.onset] ?? p.onset;
  let rime = rimeSay(p.onset === 'qu' && p.vowels === 'y' ? 'uy' : p.vowels, p.coda);
  if (p.onset === 'qu' && rime.startsWith('w')) rime = rime.slice(1); // quy -> "kwee"
  if (on.endsWith('y') && rime.startsWith('ee')) on = on.slice(0, -1);
  return on + rime;
}

/** Approximate English respelling of a phrase: "xin chào" -> "seen chow". */
export const respell = (text) => syllables(text).map(saySyllable).join(' ');

export const TONES = Object.keys(MARK_OF);
