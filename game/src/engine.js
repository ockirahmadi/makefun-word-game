// The game itself, with no DOM in it: a state machine the renderer paints and the
// input layer drives. Screens: title, play, paused, levelClear, win, lose.
// A level is won by forging its goal of compound words before the clock runs out;
// the game is won by clearing all three levels, and lost when the clock hits zero
// or the sparks run out. Every correct fuse in a row raises the heat multiplier;
// a wrong fuse costs a spark and cools the forge back to x1.
import {
  CHAIN_BONUS_PER_LINK,
  GOLDEN_MULTIPLIER,
  HINT_COST,
  LEVELS,
  MAX_HEAT,
  POINTS_PER_LETTER,
  TIME_BONUS_PER_SECOND,
} from './config.js';
import { createRandom, shuffle } from './random.js';
import { formsWord, generateLevel, openingTiles, refillTiles } from './levels.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_LEVEL_CLEAR = 'levelClear';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

export const LOSE_TIME = 'time';
export const LOSE_SPARKS = 'sparks';

/**
 * A fresh game. `seed` drives every level's board; the same seed always deals the
 * same game, which is what the screenshot scenes rely on.
 */
export function createGame(seed) {
  const random = createRandom(seed);
  const game = {
    seed,
    random,
    screen: SCREEN_TITLE,
    levelIndex: 0,
    level: null,
    tiles: [],
    nextTileId: 0,
    selectedId: null,
    hintId: null,
    goldenId: null,
    score: 0,
    best: 0,
    combo: 0,
    heat: 1,
    forged: 0,
    forgedWords: [],
    // The letter-chain twist: words forged in a row where each word starts with
    // the last letter of the one before it link a chain (RAINBOW, then WATERFALL).
    // `chain` is the current chain's length, `chainWords` its words in order, and
    // `bestChain` the longest chain of this game. A word that does not link starts
    // a fresh chain of one; a wrong fuse breaks the chain entirely.
    chain: 0,
    chainWords: [],
    bestChain: 0,
    bestChainWords: [],
    sparks: LEVELS[0].sparks,
    timeLeft: LEVELS[0].seconds,
    timeBonus: 0,
    loseReason: null,
    message: 'Pick two word parts that fuse into one real word.',
    lastFuse: null,
    paused: false,
  };
  return game;
}

function startLevel(game, levelIndex) {
  const level = generateLevel(levelIndex, game.random);
  game.levelIndex = levelIndex;
  game.level = level;
  game.tiles = openingTiles(level, game.random);
  game.nextTileId = game.tiles.length;
  game.selectedId = null;
  game.hintId = null;
  game.forged = 0;
  game.sparks = level.cfg.sparks;
  game.timeLeft = level.cfg.seconds;
  game.timeBonus = 0;
  game.goldenId = pickGolden(game);
  game.message = `Level ${levelIndex + 1}: forge ${level.cfg.goal} compound words before the clock runs out.`;
}

/** One of the compounds on the board, chosen to pay double when it is forged. */
function pickGolden(game) {
  const onBoard = new Set(game.tiles.map((tile) => tile.compoundId).filter(Boolean));
  const ids = [...onBoard];
  if (ids.length === 0) return null;
  return ids[Math.floor(game.random() * ids.length)];
}

export function startGame(game) {
  game.score = 0;
  game.combo = 0;
  game.heat = 1;
  game.forgedWords = [];
  game.chain = 0;
  game.chainWords = [];
  game.bestChain = 0;
  game.bestChainWords = [];
  game.loseReason = null;
  game.lastFuse = null;
  startLevel(game, 0);
  game.screen = SCREEN_PLAY;
}

export function playAgain(game) {
  startGame(game);
}

export function pauseGame(game) {
  if (game.screen !== SCREEN_PLAY) return;
  game.screen = SCREEN_PAUSED;
  game.message = 'Paused. Take a breath — the forge waits.';
}

export function resumeGame(game) {
  if (game.screen !== SCREEN_PAUSED) return;
  game.screen = SCREEN_PLAY;
  game.message = 'Back at the forge.';
}

/** The clock: returns true when the game just ended on time. */
export function tick(game, dt) {
  if (game.screen !== SCREEN_PLAY) return false;
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  if (game.timeLeft <= 0) {
    endGame(game, LOSE_TIME);
    return true;
  }
  return false;
}

function endGame(game, reason) {
  game.loseReason = reason;
  game.screen = SCREEN_LOSE;
  game.selectedId = null;
  game.message = reason === LOSE_TIME
    ? 'The clock ran out with words still unforged.'
    : 'The last spark died — three wrong fuses in one level.';
}

function levelCleared(game) {
  game.timeBonus = Math.ceil(game.timeLeft) * TIME_BONUS_PER_SECOND;
  game.score += game.timeBonus;
  if (game.levelIndex + 1 >= LEVELS.length) {
    game.screen = SCREEN_WIN;
    game.message = `Every word forged. The forge is yours! Time bonus +${game.timeBonus}.`;
  } else {
    game.screen = SCREEN_LEVEL_CLEAR;
    game.message = `Level ${game.levelIndex + 1} clear! Time bonus +${game.timeBonus}.`;
  }
}

export function nextLevel(game) {
  if (game.screen !== SCREEN_LEVEL_CLEAR) return;
  startLevel(game, game.levelIndex + 1);
  game.screen = SCREEN_PLAY;
}

/** Shuffle the tiles on the board; free, and never changes what can be forged. */
export function shuffleTiles(game) {
  if (game.screen !== SCREEN_PLAY) return;
  game.tiles = shuffle(game.tiles, game.random);
  game.selectedId = null;
  game.message = 'Tiles shuffled. Same words, new places.';
}

/** Spend points to light up one tile that belongs to a real compound on the board. */
export function useHint(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.score < HINT_COST) {
    game.message = `A hint costs ${HINT_COST} points — forge a word first.`;
    return false;
  }
  const candidates = game.tiles.filter((tile) => tile.compoundId);
  if (candidates.length === 0) return false;
  game.score -= HINT_COST;
  const tile = candidates[Math.floor(game.random() * candidates.length)];
  game.hintId = tile.id;
  game.message = `Hint: the glowing tile has a partner on the board. (−${HINT_COST} points)`;
  return true;
}

function tileById(game, id) {
  return game.tiles.find((tile) => tile.id === id) ?? null;
}

/**
 * Tap a tile. Tapping the selected tile again unselects it; tapping a second tile
 * tries to fuse the pair. Returns 'fused', 'wrong', 'selected', 'deselected' or null
 * when the tap cannot do anything.
 */
export function selectTile(game, id) {
  if (game.screen !== SCREEN_PLAY) return null;
  const tile = tileById(game, id);
  if (!tile) return null;
  if (game.selectedId === id) {
    game.selectedId = null;
    game.hintId = null;
    return 'deselected';
  }
  if (game.selectedId === null) {
    game.selectedId = id;
    game.hintId = null;
    return 'selected';
  }
  const first = tileById(game, game.selectedId);
  game.selectedId = null;
  game.hintId = null;
  return fusePair(game, first, tile);
}

function fusePair(game, first, second) {
  // The pair only counts when the two tiles are the two halves of one compound
  // the level put on the board — both orders fuse the same word, read off the
  // compound itself so the word is spelled right whichever tile came first.
  const isPair = first.compoundId !== null
    && first.compoundId === second.compoundId
    && formsWord(first.text, second.text);
  const word = isPair ? first.compoundId.replace('+', '') : null;
  if (!isPair) {
    game.combo = 0;
    game.heat = 1;
    game.chain = 0;
    game.chainWords = [];
    game.sparks -= 1;
    game.lastFuse = null;
    game.message = `${first.text} + ${second.text} is not a word — the forge rejects it. A spark dies.`;
    if (game.sparks <= 0) endGame(game, LOSE_SPARKS);
    return 'wrong';
  }
  const letters = word.length;
  const golden = game.goldenId === first.compoundId;
  // The letter-chain: this word links the chain when it starts with the last
  // letter of the word just forged; otherwise it starts a fresh chain of one.
  const prevWord = game.forgedWords.length > 0
    ? game.forgedWords[game.forgedWords.length - 1]
    : null;
  const links = prevWord !== null && word[0] === prevWord[prevWord.length - 1];
  if (links) {
    game.chain += 1;
    game.chainWords.push(word);
  } else {
    game.chain = 1;
    game.chainWords = [word];
  }
  if (game.chain > game.bestChain) {
    game.bestChain = game.chain;
    game.bestChainWords = [...game.chainWords];
  }
  game.combo += 1;
  game.heat = Math.min(game.combo, MAX_HEAT);
  let points = letters * POINTS_PER_LETTER * game.heat;
  if (golden) points *= GOLDEN_MULTIPLIER;
  const chainBonus = game.chain >= 2 ? CHAIN_BONUS_PER_LINK * game.chain : 0;
  points += chainBonus;
  game.score += points;
  game.forged += 1;
  game.forgedWords.push(word);
  game.lastFuse = { word, points, golden, heat: game.heat, chain: game.chain, chainBonus };
  if (links && golden) {
    game.message = `CHAIN x${game.chain}! GOLDEN ${word} follows ${prevWord} — +${points} points (doubled, chain +${chainBonus}).`;
  } else if (links) {
    game.message = `CHAIN x${game.chain}! ${word} follows ${prevWord} — +${points} points (chain bonus +${chainBonus}).`;
  } else if (golden) {
    game.message = `GOLDEN FORGE! ${word} — ${points} points (x${game.heat} heat, doubled)!`;
  } else {
    game.message = `${word} forged! +${points} points (heat x${game.heat}).`;
  }
  // The fused tiles leave; two fresh parts slide in from the refill queue.
  const gone = new Set([first.id, second.id]);
  game.tiles = game.tiles.filter((tile) => !gone.has(tile.id));
  const refill = refillTiles(game.level, game.nextTileId);
  if (refill) {
    game.nextTileId += 2;
    game.tiles = shuffle([...game.tiles, ...refill], game.random);
  }
  game.goldenId = pickGolden(game);
  if (game.forged >= game.level.cfg.goal) levelCleared(game);
  return 'fused';
}

/** The first valid pair still on the board, for the screenshot autopilot. */
export function findValidPair(game) {
  for (let i = 0; i < game.tiles.length; i += 1) {
    for (let j = i + 1; j < game.tiles.length; j += 1) {
      const a = game.tiles[i];
      const b = game.tiles[j];
      if (a.compoundId !== null && a.compoundId === b.compoundId) return [a.id, b.id];
    }
  }
  return null;
}

/**
 * The first valid pair whose word links the letter-chain: it starts with the
 * last letter of the word just forged. Null when no pair on the board links,
 * or when no word has been forged yet.
 */
export function findChainPair(game) {
  if (game.forgedWords.length === 0) return null;
  const prev = game.forgedWords[game.forgedWords.length - 1];
  const need = prev[prev.length - 1];
  for (let i = 0; i < game.tiles.length; i += 1) {
    for (let j = i + 1; j < game.tiles.length; j += 1) {
      const a = game.tiles[i];
      const b = game.tiles[j];
      if (a.compoundId !== null && a.compoundId === b.compoundId) {
        const word = a.compoundId.replace('+', '');
        if (word[0] === need) return [a.id, b.id];
      }
    }
  }
  return null;
}
