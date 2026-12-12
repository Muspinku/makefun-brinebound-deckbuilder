// Run state factory + drifting-memory events. Pure data, no DOM.
import { DIFFICULTIES, PLAYER_MAX_HP, STARTING_GOLD } from "./config.js";
import { createRng, dailySeedText } from "./random.js";
import { STARTER_DECK_IDS, makeCardInstance } from "./cards.js";
import { generateActMap } from "./map-gen.js";

export function createRun({ seed, difficultyId } = {}) {
  const seedText = seed || dailySeedText();
  const difficulty = DIFFICULTIES[difficultyId] || DIFFICULTIES.rising;
  const rng = createRng(`${seedText}:${difficulty.id}`);
  const state = {
    screen: "title",
    seed: seedText,
    difficulty,
    rng,
    act: 1,
    floor: 0,
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    gold: STARTING_GOLD,
    deck: STARTER_DECK_IDS.map((id) => makeCardInstance(id)),
    relics: [],
    flasks: ["flask-mist"],
    map: null,
    currentNodeId: null,
    visitedNodeIds: [],
    combat: null,
    combatNodeType: null,
    draft: null,
    shop: null,
    event: null,
    treasure: null,
    message: "",
    banner: "",
    helpOpen: false,
    deckViewOpen: false,
    muted: false,
    stats: { kills: 0, battlesWon: 0, cardsPlayed: 0, startedAt: Date.now(), finishedAt: null },
  };
  state.map = generateActMap(rng, 1);
  return state;
}

export function advanceToNextAct(state) {
  state.act += 1;
  state.currentNodeId = null;
  state.visitedNodeIds = [];
  state.map = generateActMap(state.rng, state.act);
  if (state.relics.includes("lantern-oil")) {
    state.hp = Math.min(state.maxHp, state.hp + 10);
  }
}

export function runElapsedText(state) {
  const end = state.stats.finishedAt || Date.now();
  const seconds = Math.max(0, Math.round((end - state.stats.startedAt) / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(seconds % 60).padStart(2, "0")}s`;
}

// Drifting memories: 2-3 choices, each with a real consequence.
// Choice effects are applied in main.js by `effect` id.
export const EVENTS = [
  {
    id: "singing-coffer",
    title: "The Singing Coffer",
    text: "A coffer bobs against the hull, humming a toll-song in a key you almost remember. Something inside is keeping time.",
    choices: [
      { label: "Open it", detail: "Gain 45 gold, lose 6 HP to the lid's teeth.", effect: "coffer-open" },
      { label: "Sing along", detail: "Heal 10 HP. The river approves.", effect: "coffer-sing" },
      { label: "Push it away", detail: "Nothing happens. Probably.", effect: "coffer-leave" },
    ],
  },
  {
    id: "unpaid-ghost",
    title: "The Unpaid Ghost",
    text: "A ghost with empty pockets begs a crossing. \"I can pay in memory,\" it says. \"Mine, or yours.\"",
    choices: [
      { label: "Take its memory", detail: "Add a random uncommon card to your deck.", effect: "ghost-memory" },
      { label: "Ferry it free", detail: "Gain a random flask. Kindness is ballast.", effect: "ghost-free" },
      { label: "Demand coin", detail: "Gain 30 gold. It weeps brine.", effect: "ghost-coin" },
    ],
  },
  {
    id: "shrine-of-knots",
    title: "Shrine of Knots",
    text: "Every rope on the river ends here, tied around a stone. One knot has your name worked into it.",
    choices: [
      { label: "Untie your knot", detail: "Remove a random card from your deck.", effect: "knot-untie" },
      { label: "Tie it tighter", detail: "Upgrade a random card.", effect: "knot-tighten" },
      { label: "Leave an offering", detail: "Pay 25 gold, heal 14 HP.", effect: "knot-offer" },
    ],
  },
  {
    id: "mirror-water",
    title: "Mirror Water",
    text: "The surface goes perfectly still and shows you rowing the other way, toward a shore you do not recognise.",
    choices: [
      { label: "Watch yourself", detail: "Gain 8 Max HP.", effect: "mirror-watch" },
      { label: "Break the surface", detail: "Gain a random relic, lose 8 HP.", effect: "mirror-break" },
    ],
  },
];

export function rollEvent(rng) {
  return rng.pick(EVENTS);
}
