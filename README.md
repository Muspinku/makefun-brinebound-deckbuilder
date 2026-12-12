# BRINEBOUND — The Ferryman's Ledger

[![Competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Muspinku/makefun-brinebound-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![Reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Muspinku/makefun-brinebound-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

You are the last ferryman on a flooded underworld river. The dead pay their
crossing in tolls, memories, and promises — and those payments are your cards.
Some toll-keepers refuse to let anyone pass. Pay them, outwit them, or send
them down with the current.

A complete, original, offline roguelike deckbuilder that runs in a desktop
browser. No network requests, no external assets, no build step.

Competition: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

## Run it

```sh
node serve.ts            # serves game/ at http://localhost:8080
node serve.ts --port 9000
```

Then open the printed URL in a desktop browser. You can also open
`game/index.html` through any static file server. A fixed run can be shared
with `?seed=your-seed`.

Headless logic tests (no browser needed):

```sh
node test-headless.mjs
```

## How to play

- **Begin the Crossing** from the title screen; pick a difficulty
  (Calm Crossing / Rising Tide / The Flood).
- Travel a branching river map across **3 acts**. Click a glowing node to
  move: battles, elites, lantern shrines (rest), toll markets (shop),
  events, treasure, and a boss at the top of each act.
- In combat you have **3 energy** per turn and a hand of 5 cards. Click a
  card; if it needs a target, glowing enemies can be clicked. **End Turn**
  hands the river to the enemy, who acts on the intent shown above its head.
- Win battles to earn gold and **draft 1 of 3 cards** (or skip). Elites grant
  relics. Spend gold at toll markets, heal or upgrade at shrines.
- Defeat the Act 3 boss to finish the crossing. If your hull (HP) reaches 0,
  the ledger closes.

### Signature mechanics

- **TIDE** — Tide cards hit harder when played after a Skill in the same turn.
  Watch the Tide indicator light up.
- **ECHO** — replay the effect of the last card you played, at a discount.
- **ANCHOR** — anchored cards stay in your hand at end of turn.
- Statuses: **Brine** (damage each turn), **Exposed** (+50% damage taken),
  **Weakened** (−25% damage dealt), **Might** (+damage), **Thorns**.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Play cards, pick targets, travel the map |
| `1`–`9` | Select / play the card in that hand slot |
| `Enter` / `Space` | End turn |
| `Esc` | Cancel targeting / close overlay |
| `H` | Help / pause overlay |
| `M` | Mute |
| `R` | Restart run |

## Content

- 36 unique cards (Attack / Skill / Power, three rarities, all upgradeable)
- 14 foes with readable, patterned intents, including 3 act bosses
- 12 passive relics, 4 flasks (potions), branching maps, shops, events
- Procedural WebAudio sound (cards, hits, blocks, coins, river ambience)
- Seeded runs: the daily seed is shown on the title screen

## Layout

```
game/index.html        page shell
game/styles.css        all visuals
game/src/config.js     tuning constants
game/src/random.js     seeded RNG + shuffle
game/src/cards.js      card catalogue
game/src/enemies.js    foe catalogue + intent patterns
game/src/relics.js     relic + flask catalogue
game/src/map-gen.js    branching act maps
game/src/state.js      run state factory
game/src/combat.js     pure combat rules (headless-testable)
game/src/render.js     DOM rendering for every screen
game/src/input.js      keyboard bindings
game/src/audio.js      procedural WebAudio
game/src/shots.js      deterministic staged scenes (?shot=cover|map|draft|boss)
game/src/main.js       glue: screens, actions, rewards
serve.ts               tiny static server (Node stdlib)
main.ts                submission packager (dossier + copy)
test-headless.mjs      logic tests
```

Everything is original: names, art direction (deep teal, navy, brass, warm
coral), and mechanics were invented for this game.
