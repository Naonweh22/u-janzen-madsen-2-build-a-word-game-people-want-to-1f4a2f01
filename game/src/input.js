// Vowel Heist — input. One place owns every key and click, and it only ever calls
// the handlers the game hands it: fill a vowel, erase, check, start, play again.
// Vowels come from the tray buttons, from the A/E/I/O/U keys, or from clicking a
// gap and typing into it; nothing else on the page takes a key.
import { VOWELS } from './words.js';

/**
 * Wire input on `app` (the whole game root, so clicks anywhere in it are caught).
 * handlers: { onVowel(v), onBackspace(), onCheck(), onConfirm(), onStart(), onAgain(), onSelectSlot(i) }
 * Returns a detach function (unused by the game, kept for tests).
 */
export function createInput(app, handlers) {
  function onKeyDown(event) {
    const key = event.key.toUpperCase();
    if (VOWELS.includes(key) && key.length === 1) {
      event.preventDefault();
      handlers.onVowel(key);
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      handlers.onBackspace();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      handlers.onCheck();
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      handlers.onConfirm();
    }
  }

  function onClick(event) {
    const vowelBtn = event.target.closest('[data-vowel]');
    if (vowelBtn) {
      handlers.onVowel(vowelBtn.dataset.vowel);
      return;
    }
    const slotBtn = event.target.closest('[data-slot]');
    if (slotBtn) {
      handlers.onSelectSlot(Number(slotBtn.dataset.slot));
      return;
    }
    if (event.target.closest('#start-btn')) {
      handlers.onStart();
      return;
    }
    if (event.target.closest('#again-btn')) {
      handlers.onAgain();
      return;
    }
    if (event.target.closest('#check-btn')) {
      handlers.onCheck();
      return;
    }
    if (event.target.closest('#clear-btn')) {
      handlers.onBackspace();
    }
  }

  document.addEventListener('keydown', onKeyDown);
  app.addEventListener('click', onClick);
  return function detach() {
    document.removeEventListener('keydown', onKeyDown);
    app.removeEventListener('click', onClick);
  };
}
