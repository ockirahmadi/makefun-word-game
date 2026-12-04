// Boot and the one loop: the engine advances the clock, the renderer paints the
// state. ?seed=N fixes the dealt boards. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import {
  SCREEN_LEVEL_CLEAR,
  SCREEN_LOSE,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  createGame,
  nextLevel,
  pauseGame,
  playAgain,
  resumeGame,
  selectTile,
  shuffleTiles,
  startGame,
  tick,
  useHint,
} from './engine.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(seed);
let current = game;
let best = readBest();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function saveBestIfBeaten() {
  if (current.score > best) {
    best = current.score;
    saveBest(best);
  }
}

const handlers = {
  onStart() {
    startGame(current);
    draw();
  },
  onAgain() {
    playAgain(current);
    draw();
  },
  onTitle() {
    current.screen = SCREEN_TITLE;
    draw();
  },
  onNextLevel() {
    nextLevel(current);
    draw();
  },
  onTile(id) {
    selectTile(current, id);
    if (current.screen === SCREEN_WIN || current.screen === SCREEN_LOSE) saveBestIfBeaten();
    draw();
  },
  onHint() {
    useHint(current);
    draw();
  },
  onShuffle() {
    shuffleTiles(current);
    draw();
  },
  onPause() {
    if (current.screen === SCREEN_PLAY) pauseGame(current);
    else if (current.screen === SCREEN_PAUSED) resumeGame(current);
    draw();
  },
  onConfirm() {
    if (current.screen === SCREEN_TITLE) startGame(current);
    else if (current.screen === SCREEN_LEVEL_CLEAR) nextLevel(current);
    else if (current.screen === SCREEN_WIN || current.screen === SCREEN_LOSE) playAgain(current);
    draw();
  },
};

function draw() {
  render(current, best, handlers);
}

// A handle for automated play-testing in a headless browser: the live engine and
// its actions, so a driver can click real tiles and read real state.
window.__forge = { get game() { return current; }, handlers, get best() { return best; } };

function runShot(name) {
  const staged = stageShot(name, game);
  const shown = staged.game ?? game;
  if (staged.best > best) best = staged.best;
  current = shown;
  let painted = 0;
  function paint() {
    render(shown, best, handlers);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(current, handlers);
  let last = performance.now();
  let lastSecond = -1;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    const ended = tick(current, dt);
    if (ended) saveBestIfBeaten();
    // The clock is the only thing that moves on its own: repaint only when the
    // displayed second changes (or the game just ended). Handler actions repaint
    // immediately, so the page is not rebuilt sixty times a second.
    const second = Math.ceil(current.timeLeft);
    if (ended || second !== lastSecond) {
      lastSecond = second;
      draw();
    }
  }
  draw();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
