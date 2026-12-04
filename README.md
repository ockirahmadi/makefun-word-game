# Compound Forge

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ockirahmadi/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ockirahmadi/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game for the make.fun "Build a Word Game People Want to Play"
bounty. Two word parts walk into a forge — one real word walks out.

## The twist

Most word games ask you to guess a hidden word or spell from a rack. Compound
Forge asks you to **fuse** words: the board holds word parts (RAIN, BOW, SUN,
FLOWER, …) and decoys that belong to no word on the board. Tap two tiles — if
the parts join into one real English compound word (RAIN + BOW = RAINBOW) the
word is forged, scores points, and two fresh parts slide in. A wrong fuse costs
a spark. The twist on top of the fuse is the **letter-chain**: forge a word
starting with the last letter of the word you just forged — RAINBOW, then
WATERFALL — and the words link into a chain that pays a bonus for every link.
The chain is scored on screen, so a good player hunts for the next link instead
of any word.

## Rules

- **Goal:** forge the level's target number of compound words before the clock
  runs out — 4 words in 120 s, then 5 in 105 s, then 6 in 90 s.
- **Score:** each forged word pays 10 points per letter, times the heat
  multiplier. Forging words in a row without a miss raises the heat: x1, x2, up
  to x5. A golden pair (glowing gold) pays double. **Chain bonus:** a word that
  starts with the last letter of the word just forged links the chain and pays
  25 points per link in the chain (x2 pays 50, x3 pays 75). A word that does
  not link starts a fresh chain; a wrong fuse breaks it. Clearing a level adds 5
  points per second left on the clock.
- **Lose:** the clock hits zero with words still unforged, or all 3 sparks die
  to wrong fuses in one level.
- **Win:** clear all 3 levels. Play again deals a fresh board.
- **Fairness:** the only pairs on the board that form a real word are the ones
  the level put there on purpose — decoys never complete a word, and no part of
  one compound completes a word with a part of another. You are never punished
  for fusing a real word.
- **Hint (−50 points)** lights a tile that has a partner. **Shuffle** is free.

## Controls

Click or tap tiles. Keyboard: `H` hint, `S` shuffle, `P` or `Esc` pause,
`Enter` start / continue / play again. Tiles are buttons, so Tab + Enter works
too.

## The words

883 compound words in `game/src/words.js`, written for this game in three
difficulty tiers (everyday, familiar, longer/rarer). No word list was taken from
the internet or from any other file.

## Play it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

No build step, no network, no install. `game/index.html` opens in desktop
Chrome and plays with keyboard and mouse.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`,
unchanged from the kit). Screenshots are staged by `game/src/shots.js` via
`?shot=start|play|end&seed=7` — each drives the real engine forward from a
fixed seed, so the frames are real gameplay, repeatable.

## Files

- `game/index.html` — page shell
- `game/styles.css` — all styling
- `game/src/main.js` — boot and the clock loop
- `game/src/engine.js` — the game state machine (no DOM)
- `game/src/levels.js` — level generation and the fairness checks
- `game/src/words.js` — the 883-word compound list
- `game/src/render.js` — DOM rendering
- `game/src/input.js` — keyboard shortcuts
- `game/src/random.js` — seeded RNG
- `game/src/shots.js` — staged screenshot scenes
- `main.ts` — the hand-in program
- `serve.ts` — local static server

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
