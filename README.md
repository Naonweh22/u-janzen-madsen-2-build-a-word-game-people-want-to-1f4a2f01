# Vowel Heist

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Naonweh22/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Naonweh22/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

**Vowel Heist** — the thieves stole every vowel. Each round shows a word as its
consonant skeleton (`C_M P_T_R`) with a gap for every stolen vowel, plus one short
clue. Put the vowels back from the tray and CHECK the word before the clock runs out.

The twist: you never type a consonant. The whole game is the vowels — the
smallest letters carry the whole word, and a single wrong vowel can turn a word
you know into one you don't recognise.

## Rules

- 8 words per game, 20 seconds per word. Time out and the word is lost.
- Fill every gap, then press **CHECK** (or Enter). Green vowels are right, red
  vowels are wrong — fix the red ones and CHECK again.
- **Scoring:** 100 points per rescued word, +5 per second left on the clock,
  +10 per word in your current streak. A wrong CHECK breaks the streak.
- 80 hand-curated common English words (4–9 letters), each with one clue.

## Controls

- **Mouse:** click a vowel on the tray, click a gap to edit it, click CHECK.
- **Keyboard:** `A` `E` `I` `O` `U` to fill a gap, `Backspace` to erase,
  `Enter` to CHECK, `Space` to start / play again.

## How to run

No install, no network, no build step — static files only:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

`?seed=N` deals the same eight words every time. `?shot=start|play|end&seed=1`
stages the three screenshot scenes.

## Files

- `game/index.html` — entry point (local files only)
- `game/style.css` — all styling
- `game/src/words.js` — the 80-word list with clues (written by hand)
- `game/src/state.js` — state, rounds, timer, scoring
- `game/src/render.js` — DOM rendering for the three screens
- `game/src/input.js` — keyboard + mouse input
- `game/src/main.js` — bootstrap, game loop, `?shot=` scenes
- `main.ts` — hands `game/` + `screenshots/` in as the entry (Node 22 stdlib only)
- `vendor/makefun-game.ts` — vendored make.fun library, unchanged from the kit
- `screenshots/` — the three screenshots (how-to-play, play, end)
