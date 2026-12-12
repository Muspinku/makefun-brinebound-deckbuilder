// Tuning constants for BRINEBOUND. One place for every balance number.

export const GAME_TITLE = "BRINEBOUND";
export const GAME_TAGLINE = "The Ferryman's Ledger";

export const PLAYER_MAX_HP = 72;
export const STARTING_GOLD = 99;
export const ENERGY_PER_TURN = 3;
export const HAND_SIZE = 5;
export const MAX_HAND_SIZE = 10;
export const MAX_FLASKS = 3;
export const ACT_COUNT = 3;
export const MAP_ROWS = 8;

export const DIFFICULTIES = {
  calm: {
    id: "calm",
    name: "Calm Crossing",
    blurb: "Gentler toll-keepers. Learn the river.",
    enemyHpScale: 0.9,
    enemyDamageScale: 0.85,
    goldScale: 1.0,
  },
  rising: {
    id: "rising",
    name: "Rising Tide",
    blurb: "The intended crossing. Fair, then cruel.",
    enemyHpScale: 1.0,
    enemyDamageScale: 1.0,
    goldScale: 1.0,
  },
  flood: {
    id: "flood",
    name: "The Flood",
    blurb: "The river wants the ledger back.",
    enemyHpScale: 1.18,
    enemyDamageScale: 1.2,
    goldScale: 1.25,
  },
};

export const NODE_META = {
  battle: { icon: "⚔", label: "Toll-keeper" },
  elite: { icon: "♛", label: "Elite keeper" },
  rest: { icon: "🏮", label: "Lantern shrine" },
  shop: { icon: "⚖", label: "Toll market" },
  event: { icon: "?", label: "Drifting memory" },
  treasure: { icon: "✦", label: "Sunken cache" },
  boss: { icon: "☠", label: "Act boss" },
};

export const STATUS_META = {
  brine: { icon: "💧", name: "Brine", hint: "Takes damage at the start of its turn" },
  exposed: { icon: "◎", name: "Exposed", hint: "Takes 50% more damage" },
  weakened: { icon: "◐", name: "Weakened", hint: "Deals 25% less damage" },
  might: { icon: "⬆", name: "Might", hint: "Deals extra damage" },
  thorns: { icon: "✚", name: "Thorns", hint: "Attackers take damage back" },
};

export const REWARD_GOLD = { battle: [12, 22], elite: [28, 42], boss: [60, 85] };
export const SHOP_PRICES = { card: 48, rareCard: 92, relic: 145, remove: 75, heal: 35, flask: 42 };
export const REST_HEAL_FRACTION = 0.3;
