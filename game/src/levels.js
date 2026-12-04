// Level generation: pick the compounds and decoy parts for one level, then lay the
// tiles out. The one hard rule is fairness: on any board, the ONLY pairs that form a
// real compound word are the pairs the level put there on purpose. A decoy part never
// completes a word with anything on the board, and no part of one compound completes
// a word with a part of another, so a player is never punished for fusing a real word
// and never rewarded for a lucky accident. Generation retries with fresh shuffles
// until a board passes every check.
import { LEVELS, REFILL_EXTRA } from './config.js';
import { shuffle } from './random.js';
import { buildCompoundIndex, uniqueCompounds } from './words.js';

const INDEX = buildCompoundIndex();
const ALL = uniqueCompounds();

/** True when parts a and b join into a real compound word, in either order. */
export function formsWord(a, b) {
  return INDEX.has(`${a}+${b}`) || INDEX.has(`${b}+${a}`);
}

/** Every part that appears in any compound in the list. */
function allParts() {
  const parts = new Set();
  for (const [first, second] of ALL) {
    parts.add(first);
    parts.add(second);
  }
  return [...parts];
}

/**
 * Pick `count` compounds of tier at most `maxTier` whose parts are all different
 * from each other and from `blocked` parts, and which form no word across pairs.
 * Returns null when the shuffled draw cannot fill the count.
 */
function pickCompounds(count, maxTier, blocked, random) {
  const pool = shuffle(
    ALL.filter((entry) => entry[2] <= maxTier),
    random,
  );
  const picked = [];
  const used = new Set(blocked);
  for (const entry of pool) {
    if (picked.length >= count) break;
    const [first, second] = entry;
    if (used.has(first) || used.has(second)) continue;
    let crosses = false;
    for (const [pFirst, pSecond] of picked) {
      if (
        formsWord(first, pFirst) || formsWord(first, pSecond)
        || formsWord(second, pFirst) || formsWord(second, pSecond)
      ) {
        crosses = true;
        break;
      }
    }
    if (crosses) continue;
    picked.push(entry);
    used.add(first);
    used.add(second);
  }
  return picked.length === count ? picked : null;
}

/**
 * Pick `count` decoy parts: each is a real word part whose partner is nowhere on
 * the board, and which forms no word with any board part or with another decoy.
 * Returns null when the shuffled draw cannot fill the count.
 */
function pickDecoys(count, boardParts, random) {
  const pool = shuffle(allParts(), random);
  const picked = [];
  for (const part of pool) {
    if (picked.length >= count) break;
    if (boardParts.has(part)) continue;
    let crosses = false;
    for (const other of boardParts) {
      if (formsWord(part, other)) {
        crosses = true;
        break;
      }
    }
    if (crosses) continue;
    for (const other of picked) {
      if (formsWord(part, other)) {
        crosses = true;
        break;
      }
    }
    if (crosses) continue;
    picked.push(part);
    boardParts.add(part);
  }
  return picked.length === count ? picked : null;
}

/**
 * Build one level: the compounds to forge (goal + refill extras), the decoys, and
 * the opening board. `random` is seeded, so the same seed always builds the same
 * level. Throws when no fair board can be built after many tries.
 */
export function generateLevel(levelIndex, random) {
  const cfg = LEVELS[levelIndex];
  const totalCompounds = cfg.goal + REFILL_EXTRA;
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const compounds = pickCompounds(totalCompounds, cfg.maxTier, new Set(), random);
    if (compounds === null) continue;
    const boardParts = new Set();
    for (const [first, second] of compounds) {
      boardParts.add(first);
      boardParts.add(second);
    }
    const decoys = pickDecoys(cfg.decoys, boardParts, random);
    if (decoys === null) continue;
    const opening = compounds.slice(0, cfg.compoundsOnBoard);
    const queue = compounds.slice(cfg.compoundsOnBoard);
    return { cfg, compounds, opening, queue, decoys };
  }
  throw new Error(`no fair board found for level ${levelIndex + 1}`);
}

/** Lay tiles out for the opening board: each opening compound's two parts plus decoys. */
export function openingTiles(level, random) {
  const tiles = [];
  let id = 0;
  for (const [first, second] of level.opening) {
    const compoundId = `${first}+${second}`;
    tiles.push({ id: id++, text: first, compoundId, kind: 'part' });
    tiles.push({ id: id++, text: second, compoundId, kind: 'part' });
  }
  for (const decoy of level.decoys) {
    tiles.push({ id: id++, text: decoy, compoundId: null, kind: 'decoy' });
  }
  return shuffle(tiles, random);
}

/** Two fresh tiles for the next queued compound, or null when the queue is empty. */
export function refillTiles(level, nextId) {
  const entry = level.queue.shift();
  if (!entry) return null;
  const [first, second] = entry;
  const compoundId = `${first}+${second}`;
  return [
    { id: nextId, text: first, compoundId, kind: 'part' },
    { id: nextId + 1, text: second, compoundId, kind: 'part' },
  ];
}
