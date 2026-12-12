// Headless logic tests: pure rules only, no DOM. Run: node test-headless.mjs
import { createRng } from "./game/src/random.js";
import { CARDS, STARTER_DECK_IDS, makeCardInstance, rollDraftOptions } from "./game/src/cards.js";
import { ENEMIES, intentLabel } from "./game/src/enemies.js";
import { RELICS } from "./game/src/relics.js";
import { generateActMap, mapReachesBoss, reachableNodeIds } from "./game/src/map-gen.js";
import { createRun } from "./game/src/state.js";
import { createCombat, drawCards, endPlayerTurn, isTideActive, playCard } from "./game/src/combat.js";

let failures = 0;
function check(name, condition) {
  if (condition) {
    console.log(`PASS ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}`);
  }
}

// --- Content counts ---
check("36 unique cards", CARDS.length === 36 && new Set(CARDS.map((c) => c.id)).size === 36);
check("14 foes", ENEMIES.length === 14);
check("12 relics", RELICS.length === 12);
check("starter deck has 10 cards", STARTER_DECK_IDS.length === 10);

// --- RNG determinism ---
const rngA = createRng("test-seed");
const rngB = createRng("test-seed");
const sequenceA = Array.from({ length: 8 }, () => rngA.int(1, 100));
const sequenceB = Array.from({ length: 8 }, () => rngB.int(1, 100));
check("seeded RNG is deterministic", JSON.stringify(sequenceA) === JSON.stringify(sequenceB));
const shuffled = createRng("shuffle").shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
check("shuffle keeps every element", shuffled.slice().sort().join() === "1,2,3,4,5,6,7,8");

// --- Map connectivity ---
for (const act of [1, 2, 3]) {
  const map = generateActMap(createRng(`map-${act}`), act);
  check(`act ${act} map reaches its boss`, mapReachesBoss(map));
  check(`act ${act} boss sits alone on the top row`,
    map.nodes.filter((n) => n.type === "boss").length === 1);
  check(`act ${act} start nodes are reachable`,
    reachableNodeIds(map, null, []).length === map.startNodeIds.length);
}

// --- Draft rewards ---
const draft = rollDraftOptions(createRng("draft"), 3);
check("draft offers 3 distinct cards", draft.length === 3 && new Set(draft).size === 3);

// --- Combat: damage, block, intent ---
const state = createRun({ seed: "headless-combat", difficultyId: "rising" });
createCombat(state, ["coin-biter"], "battle");
const combat = state.combat;
check("opening hand is 5 cards", combat.hand.length === 5);
check("energy starts at 3", combat.energy === 3);
check("enemy shows a readable intent", /⚔|🛡/.test(intentLabel(combat.enemies[0].intent)));

const enemy = combat.enemies[0];
const enemyHpBefore = enemy.hp;
combat.hand = [makeCardInstance("oar-strike")];
combat.energy = 3;
const strike = playCard(state, combat.hand[0].uid, enemy.uid);
check("attack card plays and damages the enemy", strike.ok && enemy.hp === enemyHpBefore - 6);
check("played card lands in discard", combat.discardPile.length === 1);

// Block absorbs damage before HP.
enemy.block = 4;
combat.hand = [makeCardInstance("oar-strike")];
const hpBeforeBlockedHit = enemy.hp;
playCard(state, combat.hand[0].uid, enemy.uid);
check("enemy Guard absorbs damage first", enemy.hp === hpBeforeBlockedHit - 2 && enemy.block === 0);

// Tide: a Skill first empowers the next Tide card.
combat.hand = [makeCardInstance("brace-hull"), makeCardInstance("current-slash")];
combat.energy = 3;
playCard(state, combat.hand[0].uid, null);
check("Tide rises after a Skill", isTideActive(combat));
const hpBeforeTide = enemy.hp;
playCard(state, combat.hand[0].uid, enemy.uid);
check("Tide card deals its bonus damage (7+4)", enemy.hp === hpBeforeTide - 11);

// Energy gate.
combat.hand = [makeCardInstance("drown-the-ledger")];
combat.energy = 1;
const tooExpensive = playCard(state, combat.hand[0].uid, null);
check("unaffordable card is refused", !tooExpensive.ok);

// Anchor cards stay in hand at end of turn; others discard.
const anchorState = createRun({ seed: "headless-anchor", difficultyId: "rising" });
createCombat(anchorState, ["drowned-clerk"], "battle");
anchorState.combat.hand = [makeCardInstance("still-water"), makeCardInstance("oar-strike")];
anchorState.combat.drawPile = [makeCardInstance("oar-strike")];
endPlayerTurn(anchorState);
check("ANCHOR card is retained through end of turn",
  anchorState.combat.hand.some((c) => c.cardId === "still-water"));

// Enemy turn applies its intent to the player.
const intentState = createRun({ seed: "headless-intent", difficultyId: "rising" });
createCombat(intentState, ["silt-hound"], "battle");
intentState.combat.hand = [];
const playerHpBefore = intentState.hp;
endPlayerTurn(intentState);
check("enemy intent damages the player on its turn", intentState.hp < playerHpBefore);
check("new player turn refills energy", intentState.combat.energy === 3);
check("new player turn draws a fresh hand", intentState.combat.hand.length >= 5);

// Brine ticks at the start of the enemy turn.
const brineState = createRun({ seed: "headless-brine", difficultyId: "rising" });
createCombat(brineState, ["vault-keeper"], "battle");
brineState.combat.hand = [];
const brineEnemy = brineState.combat.enemies[0];
brineEnemy.status.brine = 5;
const brineHpBefore = brineEnemy.hp;
endPlayerTurn(brineState);
check("Brine deals damage then fades by one",
  brineEnemy.hp === brineHpBefore - 5 && brineEnemy.status.brine === 4);

// Deck exhaustion reshuffles the discard pile.
const drawState = createRun({ seed: "headless-draw", difficultyId: "rising" });
createCombat(drawState, ["coin-biter"], "battle");
drawState.combat.hand = [];
drawState.combat.drawPile = [];
drawState.combat.discardPile = [makeCardInstance("oar-strike"), makeCardInstance("brace-hull")];
drawCards(drawState, 2);
check("empty draw pile reshuffles discard", drawState.combat.hand.length === 2);

// Killing the last enemy wins the combat.
const winState = createRun({ seed: "headless-win", difficultyId: "rising" });
createCombat(winState, ["lantern-moth"], "battle");
winState.combat.enemies[0].hp = 3;
winState.combat.hand = [makeCardInstance("oar-strike")];
playCard(winState, winState.combat.hand[0].uid, winState.combat.enemies[0].uid);
check("sinking the last foe wins the combat", winState.combat.over === "win");

console.log(failures === 0 ? "\nALL TESTS PASS" : `\n${failures} TEST(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
