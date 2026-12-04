// Paints the game into the page: one DOM tree per screen, rebuilt from the engine
// state on every change. Tiles are real <button>s, so the game works with a mouse,
// touch, and keyboard, and a screen reader hears the same message line the eye reads.
import { LEVELS } from './config.js';
import {
  SCREEN_LEVEL_CLEAR,
  SCREEN_LOSE,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
} from './engine.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (typeof text === 'string') node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const total = Math.ceil(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function header(game, best) {
  const head = el('header', 'hud');
  const score = el('div', 'hud-stat');
  score.append(el('span', 'hud-label', 'SCORE'), el('strong', 'hud-value', String(game.score)));
  const level = el('div', 'hud-stat');
  level.append(
    el('span', 'hud-label', 'LEVEL'),
    el('strong', 'hud-value', `${game.levelIndex + 1} / ${LEVELS.length}`),
  );
  const bestEl = el('div', 'hud-stat');
  bestEl.append(el('span', 'hud-label', 'BEST'), el('strong', 'hud-value', String(Math.max(best, game.score))));
  const sparks = el('div', 'hud-stat');
  sparks.append(el('span', 'hud-label', 'SPARKS'), el('strong', 'hud-value sparks', '✦'.repeat(Math.max(0, game.sparks)) || '—'));
  head.append(score, level, bestEl, sparks);
  return head;
}

function timerBar(game) {
  const wrap = el('div', 'timer');
  const cfg = LEVELS[game.levelIndex];
  const fill = el('div', 'timer-fill');
  fill.style.width = `${Math.max(0, (game.timeLeft / cfg.seconds) * 100)}%`;
  if (game.timeLeft <= 15) fill.classList.add('low');
  wrap.append(fill, el('span', 'timer-text', formatTime(game.timeLeft)));
  return wrap;
}

function goalPips(game) {
  const wrap = el('div', 'goal');
  wrap.append(el('span', 'goal-label', `Forge ${game.level.cfg.goal} words:`));
  for (let i = 0; i < game.level.cfg.goal; i += 1) {
    const pip = el('span', `goal-pip${i < game.forged ? ' done' : ''}`, '●');
    wrap.append(pip);
  }
  const heat = el('span', 'heat', `Heat x${game.heat}${game.combo > 1 ? ` · ${game.combo} in a row` : ''}`);
  wrap.append(heat);
  return wrap;
}

function tileGrid(game, onTile) {
  const grid = el('div', 'tiles');
  const columns = game.tiles.length > 12 ? 4 : 4;
  grid.style.setProperty('--cols', String(columns));
  for (const tile of game.tiles) {
    const button = el('button', 'tile', tile.text);
    button.type = 'button';
    button.dataset.id = String(tile.id);
    if (tile.id === game.selectedId) button.classList.add('selected');
    if (tile.compoundId !== null && tile.compoundId === game.goldenId) button.classList.add('golden');
    if (tile.id === game.hintId) button.classList.add('hint');
    button.setAttribute('aria-label', `Word part ${tile.text}`);
    button.addEventListener('click', () => onTile(tile.id));
    grid.append(button);
  }
  return grid;
}

function forgeLog(game) {
  const log = el('div', 'forge-log');
  log.append(el('h2', null, 'Forged words'));
  if (game.forgedWords.length === 0) {
    log.append(el('p', 'muted', 'Nothing forged yet — pick two parts that make one word.'));
  } else {
    const list = el('p', 'forged-list', game.forgedWords.join('  ·  '));
    log.append(list);
  }
  return log;
}

function controls(game, handlers) {
  const row = el('div', 'controls');
  const hint = el('button', 'btn', `Hint (−50)`);
  hint.type = 'button';
  hint.addEventListener('click', handlers.onHint);
  const shuffle = el('button', 'btn', 'Shuffle');
  shuffle.type = 'button';
  shuffle.addEventListener('click', handlers.onShuffle);
  const pause = el('button', 'btn', game.screen === SCREEN_PAUSED ? 'Resume' : 'Pause');
  pause.type = 'button';
  pause.addEventListener('click', handlers.onPause);
  row.append(hint, shuffle, pause);
  return row;
}

function messageLine(game) {
  const line = el('p', 'message', game.message);
  if (game.lastFuse) line.classList.add('good');
  return line;
}

function overlay(title, lines, buttons) {
  const wrap = el('div', 'overlay');
  const card = el('div', 'card');
  card.append(el('h1', null, title));
  for (const line of lines) card.append(el('p', null, line));
  const row = el('div', 'controls');
  for (const button of buttons) row.append(button);
  card.append(row);
  wrap.append(card);
  return wrap;
}

function titleScreen(game, best, handlers) {
  const wrap = el('div', 'screen title-screen');
  const card = el('div', 'card wide');
  card.append(el('h1', 'game-title', 'Compound Forge'));
  card.append(el('p', 'tagline', 'Two word parts walk into a forge. One real word walks out.'));
  const how = el('div', 'howto');
  how.append(el('h2', null, 'How to play'));
  const rules = el('ol', null);
  const items = [
    'Tap two tiles to fuse them. If the two parts make ONE real compound word — RAIN + BOW = RAINBOW — the word is forged and scores points.',
    'Decoy parts look tempting but belong to no word on the board. A wrong fuse costs a spark.',
    'Forge words in a row to raise the heat: x1, x2, up to x5. A golden pair pays double.',
    'Each level asks for more words in less time. Clear all 3 levels to win. Lose all 3 sparks, or let the clock hit zero, and the forge goes cold.',
    'Hint (−50 points) lights a tile that has a partner. Shuffle is free.',
  ];
  for (const item of items) rules.append(el('li', null, item));
  how.append(rules);
  card.append(how);
  card.append(el('p', 'controls-note', 'Controls: click or tap tiles · H hint · S shuffle · P pause · Enter to start'));
  if (best > 0) card.append(el('p', 'muted', `Best score so far: ${best}`));
  const start = el('button', 'btn big', 'Start forging');
  start.type = 'button';
  start.addEventListener('click', handlers.onStart);
  const startRow = el('div', 'controls');
  startRow.append(start);
  card.append(startRow);
  wrap.append(card);
  return wrap;
}

function playScreen(game, best, handlers) {
  const wrap = el('div', 'screen play-screen');
  wrap.append(header(game, best));
  wrap.append(timerBar(game));
  wrap.append(goalPips(game));
  wrap.append(messageLine(game));
  wrap.append(tileGrid(game, handlers.onTile));
  wrap.append(controls(game, handlers));
  wrap.append(forgeLog(game));
  return wrap;
}

function endScreen(game, best, handlers) {
  const won = game.screen === SCREEN_WIN;
  const title = won ? 'The forge is yours!' : 'The forge goes cold';
  const lines = [
    won
      ? `You forged all ${game.forgedWords.length} words across 3 levels.`
      : game.loseReason === 'time'
        ? 'The clock ran out with words still unforged.'
        : 'Three wrong fuses in one level — the last spark died.',
    `Final score: ${game.score}  ·  Best: ${Math.max(best, game.score)}`,
    game.forgedWords.length > 0 ? `Words forged: ${game.forgedWords.join(', ')}` : 'No words forged this time.',
  ];
  const again = el('button', 'btn big', 'Play again');
  again.type = 'button';
  again.addEventListener('click', handlers.onAgain);
  const titleBtn = el('button', 'btn', 'How to play');
  titleBtn.type = 'button';
  titleBtn.addEventListener('click', handlers.onTitle);
  return overlay(title, lines, [again, titleBtn]);
}

/** Rebuild the whole page from the engine state. */
export function render(game, best, handlers) {
  const root = document.getElementById('app');
  root.replaceChildren();
  const status = document.getElementById('status');
  status.textContent = game.message;
  if (game.screen === SCREEN_TITLE) {
    root.append(titleScreen(game, best, handlers));
  } else if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSED) {
    root.append(playScreen(game, best, handlers));
    if (game.screen === SCREEN_PAUSED) {
      const again = el('button', 'btn big', 'Resume');
      again.type = 'button';
      again.addEventListener('click', handlers.onPause);
      root.append(overlay('Paused', ['The clock is stopped. The tiles will wait.'], [again]));
    }
  } else if (game.screen === SCREEN_LEVEL_CLEAR) {
    root.append(playScreen(game, best, handlers));
    const next = el('button', 'btn big', `Start level ${game.levelIndex + 2}`);
    next.type = 'button';
    next.addEventListener('click', handlers.onNextLevel);
    root.append(overlay(`Level ${game.levelIndex + 1} clear!`, [
      `Time bonus: +${game.timeBonus} points.`,
      `Score so far: ${game.score}. Next level: forge ${LEVELS[game.levelIndex + 1].goal} words in ${LEVELS[game.levelIndex + 1].seconds} seconds.`,
    ], [next]));
  } else if (game.screen === SCREEN_WIN || game.screen === SCREEN_LOSE) {
    root.append(endScreen(game, best, handlers));
  }
}
