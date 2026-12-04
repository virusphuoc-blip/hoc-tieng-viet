// Checks all learning content in src/data (run: npm run check-data). Exits with code 1 on any error.
// - counts words per level / Part / lesson (each lesson has 12 words, at least 1,000 words in total)
// - duplicate words (same Vietnamese word twice anywhere), duplicate ids
// - missing meaning, pronunciation guide, example sentence or example translation
// - the example sentence must contain the word
// - every Vietnamese syllable must be well-formed with the tone mark on the right vowel
//   (catches typos such as "mũôn", "cin", or -p/-t/-c/-ch syllables with the wrong tone)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syllableErrors, syllables } from './viet.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = path.join(root, 'src/data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(data, f), 'utf8'));
const errors = [];
const warnings = [];
const MIN_WORDS = 1000;
const WORDS_PER_LESSON = 12;
// Loanwords / names that are not native Vietnamese syllables but are written this way in Vietnamese.
const ALLOW = new Set(read('allow-words.json').words.map((w) => w.toLowerCase()));

const checkText = (where, text) => {
  if (typeof text !== 'string' || !text.trim()) return errors.push(`${where}: empty text`);
  if (text !== text.normalize('NFC')) errors.push(`${where}: not NFC-normalized`);
  for (const s of syllables(text)) {
    if (ALLOW.has(s)) continue;
    for (const e of syllableErrors(s)) errors.push(`${where}: ${e}`);
  }
};

const levels = read('levels.json').levels;
const levelIds = new Set(levels.map((l) => l.id));
const files = fs.readdirSync(path.join(data, 'vocab')).filter((f) => f.endsWith('.json')).sort();
const seenVi = new Map();
const seenIds = new Set();
const perLevel = {};
let total = 0;
for (const f of files) {
  const part = read(`vocab/${f}`);
  if (!levelIds.has(part.level)) errors.push(`${f}: unknown level ${part.level}`);
  if (!part.title || !part.desc) errors.push(`${f}: missing Part title/desc`);
  for (const l of part.lessons) {
    if (seenIds.has(l.id)) errors.push(`${f}: duplicate lesson id ${l.id}`);
    seenIds.add(l.id);
    if (!l.title || !l.icon) errors.push(`${l.id}: missing title/icon`);
    if (l.words.length !== WORDS_PER_LESSON) errors.push(`${l.id} (${l.title}): has ${l.words.length} words, expected ${WORDS_PER_LESSON}`);
    const lessonEn = new Set();
    for (const w of l.words) {
      const at = `${l.id} "${w.vi}"`;
      total++;
      perLevel[part.level] = (perLevel[part.level] ?? 0) + 1;
      for (const k of ['vi', 'en', 'pron']) if (!w[k] || !String(w[k]).trim()) errors.push(`${at}: missing ${k}`);
      if (!w.ex?.vi) errors.push(`${at}: missing example sentence`);
      if (!w.ex?.en) errors.push(`${at}: missing example translation`);
      if (!w.vi) continue;
      checkText(`${at} word`, w.vi);
      if (w.ex?.vi) {
        checkText(`${at} example`, w.ex.vi);
        if (!w.ex.vi.toLowerCase().includes(w.vi.toLowerCase())) errors.push(`${at}: example "${w.ex.vi}" does not contain the word`);
      }
      const key = w.vi.toLowerCase();
      if (seenVi.has(key)) errors.push(`${at}: duplicate word (also in ${seenVi.get(key)})`);
      seenVi.set(key, l.id);
      const en = w.en?.toLowerCase();
      if (lessonEn.has(en)) errors.push(`${at}: two words in the lesson share the meaning "${w.en}"`);
      lessonEn.add(en);
    }
  }
}
if (total < MIN_WORDS) errors.push(`only ${total} words, need at least ${MIN_WORDS}`);

// Alphabet, tones, grammar and dialogues
const alphabet = read('alphabet.json');
if (alphabet.letters.length !== 29) errors.push(`alphabet has ${alphabet.letters.length} letters, expected 29`);
for (const x of [...alphabet.letters, ...alphabet.sounds]) {
  if (!x.say || !x.tip) errors.push(`alphabet ${x.letter ?? x.sound}: missing say/tip`);
  for (const e of x.examples ?? []) {
    checkText(`alphabet ${x.letter ?? x.sound} example`, e.vi);
    if (!e.en) errors.push(`alphabet example ${e.vi}: missing meaning`);
  }
}
const tones = read('tones.json');
if (tones.tones.length !== 6) errors.push(`tones.json has ${tones.tones.length} tones, expected 6`);
for (const t of tones.tones) for (const e of t.examples) {
  checkText(`tone ${t.id} example`, e.vi);
  if (!e.en || !e.pron) errors.push(`tone ${t.id} example ${e.vi}: missing meaning/pron`);
}
for (const s of tones.minimalSets) for (const e of s.words) {
  checkText(`minimal set ${s.base}`, e.vi);
  if (!e.en) errors.push(`minimal set ${s.base} ${e.vi}: missing meaning`);
}
const grammar = read('grammar.json');
for (const g of grammar.topics) {
  if (!g.title || !g.explain) errors.push(`grammar ${g.id}: missing title/explain`);
  for (const e of g.examples) {
    checkText(`grammar ${g.id} example`, e.vi);
    if (!e.en) errors.push(`grammar ${g.id} "${e.vi}": missing translation`);
  }
}
const dialogues = read('dialogues.json');
for (const d of dialogues.dialogues) {
  if (d.lines.length < 4) errors.push(`dialogue ${d.id}: too short`);
  for (const ln of d.lines) {
    checkText(`dialogue ${d.id}`, ln.vi);
    if (!ln.en || !ln.who) errors.push(`dialogue ${d.id} "${ln.vi}": missing translation/speaker`);
  }
  for (const v of d.vocab) {
    checkText(`dialogue ${d.id} vocab`, v.vi);
    if (!v.en) errors.push(`dialogue ${d.id} vocab ${v.vi}: missing meaning`);
    if (!d.lines.some((ln) => ln.vi.toLowerCase().includes(v.vi.toLowerCase()))) warnings.push(`dialogue ${d.id}: vocab "${v.vi}" is not used in the lines`);
  }
}

console.log(`Words: ${total} (${Object.entries(perLevel).map(([k, v]) => `${k}: ${v}`).join(', ')}) in ${seenIds.size} lessons, ${files.length} Parts`);
console.log(`Alphabet: ${alphabet.letters.length} letters · Tones: ${tones.tones.length} · Grammar: ${grammar.topics.length} topics · Dialogues: ${dialogues.dialogues.length}`);
for (const w of warnings) console.warn('warning:', w);
if (errors.length) {
  for (const e of errors) console.error('error:', e);
  console.error(`\n${errors.length} error(s)`);
  process.exit(1);
}
console.log('All checks passed.');
