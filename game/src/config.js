// Every tuning number and colour in one place. Nothing here depends on the screen size:
// the layout is a fluid page, so the game reads at desktop width and at ~300 px across.

/** The three levels: goal compounds to forge, seconds on the clock, sparks, board size. */
export const LEVELS = [
  { goal: 4, seconds: 120, sparks: 3, compoundsOnBoard: 4, decoys: 4, maxTier: 1 },
  { goal: 5, seconds: 105, sparks: 3, compoundsOnBoard: 5, decoys: 4, maxTier: 2 },
  { goal: 6, seconds: 90, sparks: 3, compoundsOnBoard: 6, decoys: 4, maxTier: 3 },
];

/** How many extra compounds wait in the refill queue beyond the level goal. */
export const REFILL_EXTRA = 2;

/** Points per letter of a forged compound, before the heat multiplier. */
export const POINTS_PER_LETTER = 10;
/** Chain bonus: forging a word that starts with the last letter of the word just
 * forged links a chain; each link pays this many points per link in the chain
 * (chain x2 pays 50, x3 pays 75, and so on). The twist of the game. */
export const CHAIN_BONUS_PER_LINK = 25;
/** The heat multiplier caps here (a 5-fuse streak or better). */
export const MAX_HEAT = 5;
/** A golden forge pays double. */
export const GOLDEN_MULTIPLIER = 2;
/** Points a hint costs. */
export const HINT_COST = 50;
/** Points per second left when a level is cleared. */
export const TIME_BONUS_PER_SECOND = 5;

export const PALETTE = {
  backdrop: '#171310',
  panel: '#241d18',
  panelEdge: '#4a382a',
  tile: '#f5e9d3',
  tileText: '#2b1d12',
  tileSelected: '#ffb347',
  tileGolden: '#ffd94d',
  tileHint: '#7fe3a8',
  tileWrong: '#e5534b',
  tileForged: '#8be28b',
  text: '#f7efe2',
  muted: '#c9b8a3',
  accent: '#ffb347',
  good: '#8be28b',
  bad: '#ff7a6e',
  anvil: '#3a2f26',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'compound-forge.best';
