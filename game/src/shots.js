// The screenshot scenes behind ?shot=start|play|chain|end. Each one drives the real
// engine forward from a fresh game with a fixed seed, so the frame is what a short
// game really looks like and the same seed always gives the same frame:
//   start — the title screen with the rules and controls.
//   play  — mid-level, two words forged in a letter-chain, heat x2, one golden pair.
//   chain — mid-level, three words forged in one letter-chain (the twist, x3).
//   end   — the win screen after forging every word of all three levels.
import {
  SCREEN_LOSE,
  SCREEN_PLAY,
  SCREEN_WIN,
  createGame,
  findChainPair,
  findValidPair,
  nextLevel,
  selectTile,
  startGame,
} from './engine.js';

/** Fuse valid pairs until the screen leaves play (level clear, win or lose). */
function forgeUntilDone(game) {
  let guard = 0;
  while (game.screen === SCREEN_PLAY && guard < 100) {
    const pair = findValidPair(game);
    if (!pair) break;
    selectTile(game, pair[0]);
    selectTile(game, pair[1]);
    guard += 1;
    if (game.screen === 'levelClear') nextLevel(game);
  }
}

/** Fuse one pair: a chaining pair when one links the letter-chain, else any valid pair. */
function forgeOne(game) {
  const pair = findChainPair(game) ?? findValidPair(game);
  if (!pair) return false;
  selectTile(game, pair[0]);
  selectTile(game, pair[1]);
  return true;
}

/** Forge `count` words, preferring links of the letter-chain after the first. */
function forgeChain(game, count) {
  for (let i = 0; i < count; i += 1) {
    if (game.screen !== SCREEN_PLAY) break;
    if (!forgeOne(game)) break;
  }
}

/**
 * Set `game` to the named scene and return the best score to show. Any other name
 * is the start scene.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    startGame(game);
    // Two real fuses, the second linked into a letter-chain, so the frame shows
    // forged words, a chain, a score and heat x2.
    forgeChain(game, 2);
    game.timeLeft = 87;
    return { best: 0 };
  }
  if (name === 'chain') {
    startGame(game);
    // Three real fuses in one letter-chain, so the frame shows the twist at x3.
    forgeChain(game, 3);
    game.timeLeft = 75;
    return { best: 0 };
  }
  if (name === 'end') {
    startGame(game);
    forgeUntilDone(game);
    if (game.screen === SCREEN_LOSE) {
      // A loss is not the end scene: restart with a fresh seed and forge cleanly.
      const retry = createGame(game.seed + 1);
      startGame(retry);
      forgeUntilDone(retry);
      return { best: retry.score, game: retry.screen === SCREEN_WIN ? retry : game };
    }
    return { best: game.score };
  }
  return { best: 0 };
}
