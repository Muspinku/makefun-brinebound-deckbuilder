// Deterministic staged scenes for ?shot=cover|map|draft|boss.
// Each scene is a real game state (same renderer, same rules) arranged at
// a dramatic moment, so what is captured is exactly what players see.
import { makeCardInstance } from "./cards.js";
import { createCombat } from "./combat.js";
import { generateActMap } from "./map-gen.js";

function stagedHand(cardSpecs) {
  return cardSpecs.map(([cardId, upgraded]) => makeCardInstance(cardId, upgraded));
}

function fillPiles(combat, drawCount, discardCount, exhaustCount) {
  combat.drawPile = Array.from({ length: drawCount }, () => makeCardInstance("oar-strike"));
  combat.discardPile = Array.from({ length: discardCount }, () => makeCardInstance("brace-hull"));
  combat.exhaustPile = Array.from({ length: exhaustCount }, () => makeCardInstance("second-wind"));
}

function setupCover(state) {
  state.act = 2;
  state.floor = 11;
  state.hp = 54;
  state.maxHp = 72;
  state.gold = 168;
  state.relics = ["brass-compass", "tide-bell", "ferrymans-gloves", "salt-heart"];
  state.flasks = ["flask-ember", "flask-tide"];
  state.deck = [
    ...state.deck,
    makeCardInstance("undertow"), makeCardInstance("echo-coin"),
    makeCardInstance("salt-rain"), makeCardInstance("triple-toll"),
    makeCardInstance("tide-wall"), makeCardInstance("final-crossing"),
  ];
  createCombat(state, ["ledger-wraith", "brass-diver"], "battle");
  const combat = state.combat;
  combat.turn = 4;
  combat.energy = 2;
  combat.guard = 9;
  combat.skillPlayedThisTurn = true; // TIDE is rising
  combat.hand = stagedHand([
    ["oar-strike", true], ["tide-wall", false], ["current-slash", false],
    ["final-crossing", false], ["echo-coin", false],
  ]);
  fillPiles(combat, 9, 6, 1);
  combat.enemies[0].hp = 31;
  combat.enemies[0].status.brine = 3;
  combat.enemies[0].intent = { kind: "attack", amount: 11 };
  combat.enemies[1].hp = 44;
  combat.enemies[1].block = 12;
  combat.enemies[1].intent = { kind: "charge", amount: 0 };
  combat.floaters = [
    { id: 9001, text: "-14", kind: "damage", targetUid: combat.enemies[1].uid },
  ];
  combat.log = ["You play Tide Wall.", "The tide rises — Tide cards are empowered."];
  state.shotHoverUid = combat.hand[3].uid;
  state.screen = "combat";
}

function setupMap(state) {
  state.act = 2;
  state.floor = 11;
  state.hp = 54;
  state.gold = 168;
  state.relics = ["brass-compass", "tide-bell", "ferrymans-gloves"];
  state.map = generateActMap(state.rng, 2);
  // Walk a real chain three rows deep so visited/current/reachable all show.
  let node = state.map.nodeById[state.map.startNodeIds[0]];
  const visited = [node.id];
  for (let step = 0; step < 3; step += 1) {
    node = state.map.nodeById[node.next[0]];
    visited.push(node.id);
  }
  state.visitedNodeIds = visited;
  state.currentNodeId = node.id;
  state.screen = "map";
}

function setupDraft(state) {
  state.act = 2;
  state.floor = 12;
  state.hp = 49;
  state.gold = 204;
  state.relics = ["brass-compass", "widows-coin", "tide-bell"];
  state.deck = [
    ...state.deck,
    makeCardInstance("undertow"), makeCardInstance("brine-lash"),
    makeCardInstance("echo-coin", true), makeCardInstance("anchor-chain"),
    makeCardInstance("triple-toll"),
  ];
  state.draft = {
    title: "The Vault Keeper sinks — claim your toll",
    goldEarned: 36,
    options: ["final-crossing", "river-remembers", "salt-rain"],
    relicId: "memory-jar",
    nextAct: false,
  };
  state.screen = "draft";
}

function setupBoss(state) {
  state.act = 3;
  state.floor = 24;
  state.hp = 47;
  state.maxHp = 72;
  state.gold = 261;
  state.relics = ["brass-compass", "tide-bell", "ferrymans-gloves", "iron-anchor", "ledger-seal"];
  state.flasks = ["flask-mending", "flask-ember"];
  state.deck = [
    ...state.deck,
    makeCardInstance("final-crossing", true), makeCardInstance("drown-the-ledger"),
    makeCardInstance("rising-ledger"), makeCardInstance("echo-bell"),
    makeCardInstance("storm-harbour", true), makeCardInstance("name-erased"),
    makeCardInstance("grand-tide"),
  ];
  createCombat(state, ["the-flood-itself"], "boss");
  const combat = state.combat;
  combat.turn = 6;
  combat.energy = 3;
  combat.guard = 14;
  combat.skillPlayedThisTurn = true;
  combat.playerStatus.might = 3;
  combat.playerStatus.thorns = 2;
  combat.powers = [
    { powerId: "salt-rain", amount: 3 },
    { powerId: "rising-ledger", amount: 1 },
    { powerId: "echo-bell", amount: 1 },
  ];
  combat.hand = stagedHand([
    ["final-crossing", true], ["storm-harbour", true], ["name-erased", false],
    ["river-remembers", true], ["promise-kept", false],
  ]);
  fillPiles(combat, 11, 8, 2);
  combat.enemies[0].hp = 118;
  combat.enemies[0].status.brine = 5;
  combat.enemies[0].status.exposed = 1;
  combat.enemies[0].intent = { kind: "attack", amount: 10, hits: 3 };
  combat.floaters = [
    { id: 9101, text: "-26", kind: "damage", targetUid: combat.enemies[0].uid },
  ];
  combat.log = ["Salt rain stings every toll-keeper.", "THE FLOOD ITSELF gathers for a triple blow."];
  state.shotHoverUid = combat.hand[0].uid;
  state.screen = "combat";
}

export function applyShotMode(state, mode) {
  switch (mode) {
    case "cover": setupCover(state); return true;
    case "map": setupMap(state); return true;
    case "draft": setupDraft(state); return true;
    case "boss": setupBoss(state); return true;
    default: return false;
  }
}
