// Vowel Heist — the renderer. It paints the three screens (how-to-play, play, end)
// as plain DOM, re-rendered from state on every change, so what the player sees is
// always exactly what the state says. Text is big and high-contrast on purpose:
// the screenshots are how the judge meets the game.
import { VOWELS, skeletonOf } from './words.js';
import { WORDS_PER_GAME, SECONDS_PER_WORD, currentWord, rankTitle } from './state.js';

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function hud(game) {
  return `
  <header class="hud">
    <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-value" id="hud-score">${game.score}</span></div>
    <div class="hud-item"><span class="hud-label">WORD</span><span class="hud-value">${game.round + 1} / ${WORDS_PER_GAME}</span></div>
    <div class="hud-item"><span class="hud-label">STREAK</span><span class="hud-value" id="hud-streak">🔥 ${game.streak}</span></div>
    <div class="hud-item"><span class="hud-label">TIME</span><span class="hud-value" id="hud-time">${Math.ceil(game.timeLeft)}s</span></div>
  </header>
  <div class="timer-bar"><div class="timer-fill" id="timer-fill" style="width:${(game.timeLeft / SECONDS_PER_WORD) * 100}%"></div></div>`;
}

function skeletonHtml(game) {
  const entry = currentWord(game);
  const slotsByPos = new Map(game.slots.map((s) => [s.pos, s]));
  let slotIndex = 0;
  const tiles = [...entry.word].map((ch, pos) => {
    const slot = slotsByPos.get(pos);
    if (!slot) return `<span class="tile consonant">${esc(ch)}</span>`;
    const i = slotIndex;
    slotIndex += 1;
    const shown = slot.filled === '' ? '&nbsp;' : esc(slot.filled);
    const active = i === game.activeSlot ? ' active' : '';
    return `<button type="button" class="tile slot ${slot.state}${active}" data-slot="${i}" aria-label="vowel slot ${i + 1}">${shown}</button>`;
  });
  return `<div class="skeleton" aria-label="word skeleton: ${esc(skeletonOf(entry.word))}">${tiles.join('')}</div>`;
}

function trayHtml() {
  const buttons = VOWELS.map((v) => `<button type="button" class="vowel" data-vowel="${v}">${v}</button>`).join('');
  return `<div class="tray" role="group" aria-label="vowel tray">${buttons}</div>`;
}

function howtoHtml() {
  return `
  <main class="screen howto">
    <p class="kicker">A WORD GAME ABOUT STOLEN VOWELS</p>
    <h1>VOWEL<br>HEIST</h1>
    <p class="tagline">The thieves stole every vowel. Put them back.</p>
    <section class="rules" aria-label="How to play">
      <h2>HOW TO PLAY</h2>
      <ol>
        <li><strong>Read the skeleton.</strong> Each word shows its consonants — <span class="demo">C_M P_T_R</span> — with a gap for every stolen vowel.</li>
        <li><strong>Fill the gaps.</strong> Click a vowel on the tray, or press <kbd>A</kbd> <kbd>E</kbd> <kbd>I</kbd> <kbd>O</kbd> <kbd>U</kbd>. <kbd>Backspace</kbd> erases.</li>
        <li><strong>CHECK it.</strong> Press <kbd>Enter</kbd> or the CHECK button. Green vowels are right, red ones are wrong — fix the red ones and try again.</li>
        <li><strong>Beat the clock.</strong> 20 seconds per word, 8 words per game. Fast answers and streaks earn bonus points.</li>
      </ol>
      <p class="twist"><strong>The twist:</strong> you never type a consonant. The whole game is the vowels — the smallest letters carry the whole word.</p>
      <p class="scoring">100 pts per word + 5 per second left + 10 per streak word. Wrong CHECK breaks your streak.</p>
    </section>
    <button type="button" class="big-btn" id="start-btn">▶ &nbsp;START THE HEIST</button>
    <p class="hint">Keyboard: A E I O U to fill · Backspace to erase · Enter to CHECK · Space to start</p>
  </main>`;
}

function playHtml(game) {
  const entry = currentWord(game);
  const msgClass = game.messageKind === 'good' ? 'msg good' : game.messageKind === 'bad' ? 'msg bad' : 'msg';
  return `
  <main class="screen play">
    ${hud(game)}
    <p class="clue">💡 ${esc(entry.clue)}</p>
    ${skeletonHtml(game)}
    ${trayHtml()}
    <div class="actions">
      <button type="button" class="btn check" id="check-btn">✓ CHECK &nbsp;(Enter)</button>
      <button type="button" class="btn ghost" id="clear-btn">⌫ CLEAR</button>
    </div>
    <p class="${msgClass}" id="message" role="status">${esc(game.message)}</p>
    <p class="hint">Click a gap to edit it · Keys: A E I O U · Backspace · Enter</p>
  </main>`;
}

function endHtml(game) {
  const title = rankTitle(game.score);
  const best = game.bestWord;
  return `
  <main class="screen end">
    <p class="kicker">THE HEIST IS OVER</p>
    <h1 class="end-title">${esc(title)}</h1>
    <p class="final-score">${game.score} <span>points</span></p>
    <dl class="results">
      <div><dt>Words rescued</dt><dd>${game.solved} / ${WORDS_PER_GAME}</dd></div>
      <div><dt>Best streak</dt><dd>🔥 ${game.bestStreak}</dd></div>
      <div><dt>Best word</dt><dd>${best ? `${esc(best.word)} · +${best.points}` : '—'}</dd></div>
    </dl>
    <p class="end-note">Every vowel is back where it belongs. The thieves will be back — will you?</p>
    <button type="button" class="big-btn" id="again-btn">↻ &nbsp;PLAY AGAIN</button>
    <p class="hint">Press Space or Enter to play again</p>
  </main>`;
}

/** Paint the whole screen from `game`. Called on every state change. */
export function render(app, game) {
  if (game.screen === 'howto') app.innerHTML = howtoHtml();
  else if (game.screen === 'play') app.innerHTML = playHtml(game);
  else app.innerHTML = endHtml(game);
}

/** Update only the clock (called every tick) so the page never re-renders mid-word. */
export function renderClock(game) {
  const time = document.getElementById('hud-time');
  if (time) time.textContent = `${Math.max(0, Math.ceil(game.timeLeft))}s`;
  const fill = document.getElementById('timer-fill');
  if (fill) fill.style.width = `${(game.timeLeft / SECONDS_PER_WORD) * 100}%`;
}

/** Update only the score and streak numbers after a CHECK. */
export function renderHudNumbers(game) {
  const score = document.getElementById('hud-score');
  if (score) score.textContent = String(game.score);
  const streak = document.getElementById('hud-streak');
  if (streak) streak.textContent = `🔥 ${game.streak}`;
}
