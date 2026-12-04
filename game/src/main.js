// Vowel Heist — bootstrap. The game runs from three screens (how-to-play, play,
// end) and the clock ticks while a word is live. ?seed=N deals the same eight
// words every time; ?shot=start|play|end (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { createGame, startGame, fillVowel, clearSlot, selectSlot, checkWord, advanceRound, tick, stagePlayShot, stageEndShot } from './state.js';
import { render, renderClock, renderHudNumbers } from './render.js';
import { createInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const app = document.getElementById('app');
const status = document.getElementById('status');
const game = createGame(seed);

function announce(message) {
  status.textContent = message;
}

function paint() {
  render(app, game);
}

function runShot(name) {
  if (name === 'play') stagePlayShot(game);
  else if (name === 'end') stageEndShot(game);
  // Any other name (including 'start') is the how-to-play screen.
  paint();
  let painted = 0;
  (function paintAgain() {
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintAgain);
    else window.__shotReady = true;
  })();
}

function runGame() {
  let timer = null;
  let advancing = null;

  function stopTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(() => {
      // A word already solved (or timed out) is waiting to advance: the clock
      // must not fire again on it while the message is showing.
      if (game.advance) return;
      if (tick(game, 0.1)) {
        // The word timed out: show the message, then move on.
        paint();
        announce(game.message);
        scheduleAdvance(1400);
      } else {
        renderClock(game);
      }
    }, 100);
  }

  function scheduleAdvance(delay) {
    if (advancing !== null) clearTimeout(advancing);
    advancing = setTimeout(() => {
      advancing = null;
      advanceRound(game);
      paint();
      if (game.screen === 'play') {
        announce(game.message);
        startTimer();
      } else {
        stopTimer();
        announce(`Game over. ${game.score} points, ${game.solved} words rescued.`);
      }
    }, delay);
  }

  function begin() {
    startGame(game);
    paint();
    announce('Playing. Put the vowels back — 20 seconds per word.');
    startTimer();
  }

  const handlers = {
    onVowel(vowel) {
      if (game.screen !== 'play' || game.over) return;
      if (fillVowel(game, vowel)) paint();
    },
    onBackspace() {
      if (game.screen !== 'play' || game.over) return;
      if (clearSlot(game)) paint();
    },
    onSelectSlot(index) {
      if (game.screen !== 'play' || game.over) return;
      if (selectSlot(game, index)) paint();
    },
    onCheck() {
      if (game.screen === 'howto') {
        begin();
        return;
      }
      if (game.screen === 'end') {
        begin();
        return;
      }
      if (game.screen !== 'play' || game.over) return;
      if (game.advance) return; // already solved — the next word is on its way
      const result = checkWord(game);
      renderHudNumbers(game);
      paint();
      announce(game.message);
      if (result === 'right') scheduleAdvance(1100);
    },
    onConfirm() {
      if (game.screen === 'howto' || game.screen === 'end') begin();
    },
    onStart() {
      begin();
    },
    onAgain() {
      begin();
    },
  };
  createInput(app, handlers);

  // Leaving the tab pauses the clock rather than letting a word die unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopTimer();
    else if (game.screen === 'play' && !game.over && timer === null) startTimer();
  });

  paint();
  announce('Vowel Heist. Press Space or click Start to play.');
}

if (shot) runShot(shot);
else runGame();
