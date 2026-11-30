# Learn Vietnamese · Học Tiếng Việt

Free, Duolingo-style web app for foreigners (English speakers) to learn Vietnamese. No account, no backend, no paid APIs.

- **Path like GreenPanda:** Level (A1 → A2 → B1 → B2) → Part → lessons of **12 words**. Lessons unlock one by one.
- **1,044 words** (A1 360 · A2 384 · B1 168 · B2 132) in 87 lessons, each word with English meaning, approximate English pronunciation, an example sentence + translation, and Southern-dialect notes where they differ (Northern/Hanoi is the standard).
- **Sounds:** 29 letters, tricky sounds (đ, d/gi/r, tr/ch, kh, ng/ngh, nh, th, ph, final stops), the **6 tones** with pitch curves, minimal sets (ma/má/mà/mả/mã/mạ…) and a listening **tone drill**.
- **Grammar** (12 topics) and **6 dialogues** (greeting, introductions, ordering food, directions, market, hotel) with audio, translation and new words.
- **Exercises:** multiple choice, matching, listen & choose, sentence ordering, fill-in-the-blank, typing (tone-aware: "almost — check the tone marks"), speaking (optional browser speech recognition).
- **Gamification:** XP, daily XP goal, streak, 5 hearts (refill 1 every 30 min or by finishing a review), 17 badges.
- **Adaptive review** (spaced repetition): words you miss come back sooner and more often. Answers can be edited during review.
- **Mock tests** per level: optional, timed, separate from the main path.
- **Settings:** daily goal, sound on/off, speech speed, text size, pronunciation guide, answer editing.
- **Audio:** Web Speech API (`speechSynthesis`, `vi-VN`), free and built into the browser. If no Vietnamese voice is installed, the pronunciation guide is always shown.
- Progress is stored in `localStorage`.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # runs the data check, type-check, then builds to dist/
npm run preview  # serve the build
npm run check-data
npm run lint
npm test
```

## Content (edit JSON, not code)

All learning content lives in `src/data/`:

| File | Content |
| --- | --- |
| `levels.json` | Levels A1–B2, colors, mock-test settings |
| `vocab/a1-p1.json` … `vocab/b2-p2.json` | One file per level/Part: lessons and their 12 words (`vi`, `en`, `pron`, `ex.vi`, `ex.en`, optional `note`) |
| `alphabet.json` | 29 letters + tricky sounds |
| `tones.json` | 6 tones + minimal sets for the tone drill |
| `grammar.json` | Grammar topics with examples |
| `dialogues.json` | Model dialogues with translations and new words |
| `allow-words.json` | Loanwords/names allowed by the spelling check (ATM, Wi-Fi, karaoke…) |

`npm run check-data` (also run by `npm run build`) fails if:
- a lesson does not have exactly 12 words, or the course has fewer than 1,000 words;
- a word appears twice, or two words in a lesson share a meaning;
- a word is missing its meaning, pronunciation, example or example translation, or the example does not contain the word;
- any Vietnamese syllable (words, examples, grammar, dialogues, tones, alphabet) is not well-formed — wrong initial (e.g. `ngi` → `nghi`, `cin` → `kin`), impossible rime, misplaced tone mark, or a -p/-t/-c/-ch syllable without sắc/nặng.

The pronunciation (`pron`) is generated with `scripts/viet.mjs` (`respell`) and can be edited by hand in the JSON.

## Deploy

Vercel (Vite preset): build command `npm run build`, output `dist`.

© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.
