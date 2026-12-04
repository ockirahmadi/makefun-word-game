// The screenshot scenes behind ?shot=start|play|end. Each one drives the real
// engine forward from a fresh game with a fixed seed, so the frame is what a short
// game really looks like and the same seed always gives the same frame:
//   start — the title screen with the rules and controls.
//   play  — mid-level, two words already forged, heat x2, one golden pair on the board.
//   end   — the win screen after forging every word of all three levels.
import {
  SCREEN_LOSE,
  SCREEN_PLAY,
  SCREEN_WIN,
  createGame,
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

/**
 * Set `game` to the named scene and return the best score to show. Any other name
 * is the start scene.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    startGame(game);
    // Two real fuses, so the frame shows forged words, a score and heat x2.
    for (let i = 0; i < 2; i += 1) {
      const pair = findValidPair(game);
      if (!pair) break;
      selectTile(game, pair[0]);
      selectTile(game, pair[1]);
    }
    game.timeLeft = 87;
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
