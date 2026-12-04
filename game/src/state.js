// Vowel Heist — state and rules. No DOM here: this module owns the round, the timer,
// the score and the streak, and the renderer only paints what it returns.
//
// The twist: the thieves stole every vowel. Each round shows a consonant skeleton
// (C_M P_T_R) and the player puts the vowels back, one slot at a time, then CHECKs.
// A wrong CHECK turns the wrong vowels red and breaks the streak; the right ones
// turn green and stay. A word is worth 100 points, plus 5 per second left on the
// clock, plus 10 per word already in the current streak — so speed and streaks pay.
import { WORDS, VOWELS, vowelsOf } from './words.js';

export const WORDS_PER_GAME = 8;
export const SECONDS_PER_WORD = 20;
export const POINTS_PER_WORD = 100;
export const POINTS_PER_SECOND_LEFT = 5;
export const POINTS_PER_STREAK = 10;

/** Small seeded RNG (mulberry32) so ?seed=N always deals the same eight words. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh, seeded shuffle of the word list — the eight words of one game. */
export function dealWords(seed) {
  const random = createRandom(seed);
  const deck = [...WORDS];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, WORDS_PER_GAME);
}

function buildSlots(word) {
  // One slot per stolen vowel, in reading order; consonants are fixed tiles.
  const slots = [];
  [...word].forEach((ch, index) => {
    if (VOWELS.includes(ch)) slots.push({ pos: index, answer: ch, filled: '', state: 'empty' });
  });
  return slots;
}

export function createGame(seed) {
  const words = dealWords(seed);
  return {
    screen: 'howto', // 'howto' | 'play' | 'end'
    words,
    round: 0, // 0-based index into words
    slots: [],
    activeSlot: 0,
    timeLeft: SECONDS_PER_WORD,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    bestWord: null, // { word, points } — the highest-scoring word of the game
    message: '',
    messageKind: '', // '' | 'good' | 'bad' | 'info'
    over: false,
  };
}

export function currentWord(game) {
  return game.words[game.round];
}

export function startRound(game) {
  const entry = currentWord(game);
  game.slots = buildSlots(entry.word);
  game.activeSlot = 0;
  game.timeLeft = SECONDS_PER_WORD;
  game.message = `Word ${game.round + 1} of ${WORDS_PER_GAME} — put the vowels back!`;
  game.messageKind = 'info';
}

export function startGame(game) {
  game.screen = 'play';
  game.round = 0;
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.solved = 0;
  game.bestWord = null;
  game.over = false;
  startRound(game);
}

/** The first slot still waiting for a vowel (or the first wrong one, after a bad CHECK). */
function nextOpenSlot(game) {
  const empty = game.slots.findIndex((s) => s.state === 'empty');
  if (empty !== -1) return empty;
  return game.slots.findIndex((s) => s.state === 'wrong');
}

export function fillVowel(game, vowel) {
  if (game.screen !== 'play' || game.over) return false;
  const index = nextOpenSlot(game);
  if (index === -1) return false;
  const slot = game.slots[index];
  slot.filled = vowel;
  slot.state = 'filled';
  game.activeSlot = index;
  return true;
}

export function clearSlot(game) {
  if (game.screen !== 'play' || game.over) return false;
  // Backspace clears the last filled slot (wrong ones first, so a fix is one key).
  for (let i = game.slots.length - 1; i >= 0; i -= 1) {
    const slot = game.slots[i];
    if (slot.state === 'filled' || slot.state === 'wrong') {
      slot.filled = '';
      slot.state = 'empty';
      game.activeSlot = i;
      return true;
    }
  }
  return false;
}

/** Click a slot to edit it directly (the active slot becomes that one). */
export function selectSlot(game, index) {
  if (game.screen !== 'play' || game.over) return false;
  if (index < 0 || index >= game.slots.length) return false;
  const slot = game.slots[index];
  if (slot.state === 'filled' || slot.state === 'wrong' || slot.state === 'correct') {
    game.activeSlot = index;
    return true;
  }
  return false;
}

/**
 * CHECK the word. Returns 'incomplete' (slots still empty), 'wrong' (some vowels
 * off — the wrong ones turn red, the right ones green, streak breaks) or 'right'
 * (all vowels back — points, streak grows, next word). A right word advances the
 * round; the caller moves on when `game.advance` is set.
 */
export function checkWord(game) {
  if (game.screen !== 'play' || game.over) return 'idle';
  if (game.slots.some((s) => s.state === 'empty')) {
    game.message = 'Fill every gap first — a vowel is still missing.';
    game.messageKind = 'bad';
    return 'incomplete';
  }
  let allRight = true;
  for (const slot of game.slots) {
    if (slot.filled === slot.answer) slot.state = 'correct';
    else {
      slot.state = 'wrong';
      allRight = false;
    }
  }
  if (!allRight) {
    game.streak = 0;
    const wrongCount = game.slots.filter((s) => s.state === 'wrong').length;
    game.message =
      wrongCount === 1
        ? 'One vowel is off — the red slot is wrong. Fix it and CHECK again!'
        : `${wrongCount} vowels are off — the red slots are wrong. Fix them and CHECK again!`;
    game.messageKind = 'bad';
    return 'wrong';
  }
  const secondsLeft = Math.max(0, Math.ceil(game.timeLeft));
  const points = POINTS_PER_WORD + POINTS_PER_SECOND_LEFT * secondsLeft + POINTS_PER_STREAK * game.streak;
  game.score += points;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.solved += 1;
  const entry = currentWord(game);
  if (game.bestWord === null || points > game.bestWord.points) game.bestWord = { word: entry.word, points };
  game.message = `Perfect! ${entry.word} — +${points} points${game.streak > 1 ? ` (streak x${game.streak})` : ''}.`;
  game.messageKind = 'good';
  game.advance = true;
  return 'right';
}

/** Move to the next word, or to the end screen when the eight are done. */
export function advanceRound(game) {
  game.advance = false;
  if (game.round + 1 >= WORDS_PER_GAME) {
    game.screen = 'end';
    game.over = true;
    return;
  }
  game.round += 1;
  startRound(game);
}

/** The clock ran out on this word: no points, streak breaks, next word. */
export function timeOut(game) {
  if (game.screen !== 'play' || game.over) return;
  game.streak = 0;
  const entry = currentWord(game);
  game.message = `Time! The word was ${entry.word}. No points — on to the next.`;
  game.messageKind = 'bad';
  game.advance = true;
}

/** One tick of the clock (dt seconds). Returns true when the word just timed out. */
export function tick(game, dt) {
  if (game.screen !== 'play' || game.over) return false;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    timeOut(game);
    return true;
  }
  return false;
}

/** A title for the final score — the rank the player takes home. */
export function rankTitle(score) {
  if (score >= 1400) return 'Master Word Sleuth';
  if (score >= 1100) return 'Vowel Detective';
  if (score >= 800) return 'Word Rescuer';
  if (score >= 500) return 'Vowel Apprentice';
  return 'Rookie Thief-Catcher';
}

// ---- Screenshot staging (real rules, fixed scenes, for ?shot=) ----

/**
 * Stage the play screenshot: a real game at word 1, mid-round, after one CHECK
 * that got two vowels right and one wrong — green and red feedback on show.
 */
export function stagePlayShot(game) {
  startGame(game);
  const slots = game.slots;
  // Fill every slot with its answer except one, which gets a wrong vowel, then CHECK.
  const wrongAt = Math.min(2, slots.length - 1);
  slots.forEach((slot, i) => {
    slot.filled = i === wrongAt ? firstWrongVowel(slot.answer) : slot.answer;
    slot.state = 'filled';
  });
  game.timeLeft = 14;
  checkWord(game);
  // checkWord breaks the streak on a wrong CHECK; the staged scene shows the
  // run as it was before this word (2 in a row, 120 points banked).
  game.score = 120;
  game.streak = 2;
  game.message = 'One vowel is off — the red slot is wrong. Fix it and CHECK again!';
  game.messageKind = 'bad';
}

function firstWrongVowel(answer) {
  return VOWELS.find((v) => v !== answer);
}

/** Stage the end screenshot: a finished game with a fixed, readable result. */
export function stageEndShot(game) {
  startGame(game);
  game.screen = 'end';
  game.over = true;
  game.round = WORDS_PER_GAME - 1;
  game.score = 1240;
  game.streak = 4;
  game.bestStreak = 4;
  game.solved = 7;
  game.bestWord = { word: 'VOLCANO', points: 245 };
  game.message = '';
  game.messageKind = '';
}

export { vowelsOf };
