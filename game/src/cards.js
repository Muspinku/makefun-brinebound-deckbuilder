// Card catalogue: 36 original cards. Effects are declarative data so the
// combat engine (and the headless tests) can execute them without the DOM.
//
// Effect kinds: damage {amount, hits, tideBonus}, block {amount, tideBonus},
// draw {amount}, energy {amount}, heal {amount}, selfDamage {amount},
// brine/exposed/weakened/might/thorns {amount}, echo {scale},
// power {powerId}, gold {amount}.

function card(id, name, cost, type, rarity, target, text, upText, effects, upEffects, flags = {}) {
  return { id, name, cost, type, rarity, target, text, upText, effects, upEffects, ...flags };
}

export const CARDS = [
  // ---- Common attacks ----
  card("oar-strike", "Oar Strike", 1, "attack", "common", "enemy",
    "Deal 6 damage.", "Deal 9 damage.",
    [{ kind: "damage", amount: 6 }], [{ kind: "damage", amount: 9 }]),
  card("lantern-jab", "Lantern Jab", 0, "attack", "common", "enemy",
    "Deal 3 damage.", "Deal 5 damage.",
    [{ kind: "damage", amount: 3 }], [{ kind: "damage", amount: 5 }]),
  card("salt-cut", "Salt Cut", 1, "attack", "common", "enemy",
    "Deal 4 damage. Apply 3 Brine.", "Deal 6 damage. Apply 4 Brine.",
    [{ kind: "damage", amount: 4 }, { kind: "brine", amount: 3 }],
    [{ kind: "damage", amount: 6 }, { kind: "brine", amount: 4 }]),
  card("current-slash", "Current Slash", 1, "attack", "common", "enemy",
    "TIDE: Deal 7 damage. Tide bonus +4.", "TIDE: Deal 10 damage. Tide bonus +5.",
    [{ kind: "damage", amount: 7, tideBonus: 4 }],
    [{ kind: "damage", amount: 10, tideBonus: 5 }], { tide: true }),
  card("double-rapids", "Double Rapids", 1, "attack", "common", "enemy",
    "Deal 3 damage twice.", "Deal 4 damage twice.",
    [{ kind: "damage", amount: 3, hits: 2 }], [{ kind: "damage", amount: 4, hits: 2 }]),
  card("hook-and-haul", "Hook and Haul", 1, "attack", "common", "enemy",
    "Deal 5 damage. Apply 1 Exposed.", "Deal 7 damage. Apply 2 Exposed.",
    [{ kind: "damage", amount: 5 }, { kind: "exposed", amount: 1 }],
    [{ kind: "damage", amount: 7 }, { kind: "exposed", amount: 2 }]),
  card("wave-slap", "Wave Slap", 1, "attack", "common", "all",
    "Deal 4 damage to ALL enemies.", "Deal 6 damage to ALL enemies.",
    [{ kind: "damage", amount: 4 }], [{ kind: "damage", amount: 6 }]),
  card("ferrymans-price", "Ferryman's Price", 2, "attack", "common", "enemy",
    "Deal 11 damage. Gain 6 gold if this kills.", "Deal 15 damage. Gain 10 gold if this kills.",
    [{ kind: "damage", amount: 11 }, { kind: "goldOnKill", amount: 6 }],
    [{ kind: "damage", amount: 15 }, { kind: "goldOnKill", amount: 10 }]),

  // ---- Common skills ----
  card("brace-hull", "Brace the Hull", 1, "skill", "common", "self",
    "Gain 5 Guard.", "Gain 8 Guard.",
    [{ kind: "block", amount: 5 }], [{ kind: "block", amount: 8 }]),
  card("pay-in-copper", "Pay in Copper", 0, "skill", "common", "self",
    "Gain 3 Guard. Draw 1 card.", "Gain 5 Guard. Draw 1 card.",
    [{ kind: "block", amount: 3 }, { kind: "draw", amount: 1 }],
    [{ kind: "block", amount: 5 }, { kind: "draw", amount: 1 }]),
  card("deep-breath", "Deep Breath", 1, "skill", "common", "self",
    "Draw 2 cards.", "Draw 3 cards.",
    [{ kind: "draw", amount: 2 }], [{ kind: "draw", amount: 3 }]),
  card("rope-trick", "Rope Trick", 1, "skill", "common", "enemy",
    "Apply 2 Weakened.", "Apply 3 Weakened.",
    [{ kind: "weakened", amount: 2 }], [{ kind: "weakened", amount: 3 }]),
  card("still-water", "Still Water", 1, "skill", "common", "self",
    "ANCHOR. Gain 7 Guard.", "ANCHOR. Gain 10 Guard.",
    [{ kind: "block", amount: 7 }], [{ kind: "block", amount: 10 }], { anchor: true }),
  card("second-wind", "Second Wind", 0, "skill", "common", "self",
    "Gain 1 energy. Exhaust.", "Gain 1 energy. Draw 1. Exhaust.",
    [{ kind: "energy", amount: 1 }], [{ kind: "energy", amount: 1 }, { kind: "draw", amount: 1 }],
    { exhaust: true }),
  card("bandage-sail", "Bandage Sail", 1, "skill", "common", "self",
    "Heal 4 HP. Exhaust.", "Heal 7 HP. Exhaust.",
    [{ kind: "heal", amount: 4 }], [{ kind: "heal", amount: 7 }], { exhaust: true }),

  // ---- Uncommon ----
  card("undertow", "Undertow", 2, "attack", "uncommon", "enemy",
    "TIDE: Deal 12 damage. Tide bonus +6. Apply 2 Weakened.",
    "TIDE: Deal 16 damage. Tide bonus +7. Apply 2 Weakened.",
    [{ kind: "damage", amount: 12, tideBonus: 6 }, { kind: "weakened", amount: 2 }],
    [{ kind: "damage", amount: 16, tideBonus: 7 }, { kind: "weakened", amount: 2 }], { tide: true }),
  card("brine-lash", "Brine Lash", 1, "attack", "uncommon", "all",
    "Apply 4 Brine to ALL enemies.", "Apply 6 Brine to ALL enemies.",
    [{ kind: "brine", amount: 4 }], [{ kind: "brine", amount: 6 }]),
  card("triple-toll", "Triple Toll", 2, "attack", "uncommon", "enemy",
    "Deal 4 damage 3 times.", "Deal 5 damage 3 times.",
    [{ kind: "damage", amount: 4, hits: 3 }], [{ kind: "damage", amount: 5, hits: 3 }]),
  card("siphon-song", "Siphon Song", 1, "attack", "uncommon", "enemy",
    "Deal 6 damage. Heal HP equal to half the damage dealt.",
    "Deal 9 damage. Heal HP equal to half the damage dealt.",
    [{ kind: "damage", amount: 6, lifesteal: 0.5 }],
    [{ kind: "damage", amount: 9, lifesteal: 0.5 }]),
  card("tide-wall", "Tide Wall", 1, "skill", "uncommon", "self",
    "TIDE: Gain 6 Guard. Tide bonus +5 Guard.", "TIDE: Gain 8 Guard. Tide bonus +6 Guard.",
    [{ kind: "block", amount: 6, tideBonus: 5 }],
    [{ kind: "block", amount: 8, tideBonus: 6 }], { tide: true }),
  card("echo-coin", "Echo Coin", 1, "skill", "uncommon", "enemy",
    "ECHO: Replay your last card's effect at 60% strength.",
    "ECHO: Replay your last card's effect at 80% strength.",
    [{ kind: "echo", scale: 0.6 }], [{ kind: "echo", scale: 0.8 }]),
  card("anchor-chain", "Anchor Chain", 1, "skill", "uncommon", "enemy",
    "ANCHOR. Apply 2 Exposed and 2 Weakened.", "ANCHOR. Apply 3 Exposed and 2 Weakened.",
    [{ kind: "exposed", amount: 2 }, { kind: "weakened", amount: 2 }],
    [{ kind: "exposed", amount: 3 }, { kind: "weakened", amount: 2 }], { anchor: true }),
  card("borrowed-memory", "Borrowed Memory", 0, "skill", "uncommon", "self",
    "Draw 2 cards. Lose 2 HP.", "Draw 2 cards. Lose 1 HP.",
    [{ kind: "draw", amount: 2 }, { kind: "selfDamage", amount: 2 }],
    [{ kind: "draw", amount: 2 }, { kind: "selfDamage", amount: 1 }]),
  card("captains-ledger", "Captain's Ledger", 1, "skill", "uncommon", "self",
    "Gain 2 Might. Exhaust.", "Gain 3 Might. Exhaust.",
    [{ kind: "might", amount: 2 }], [{ kind: "might", amount: 3 }], { exhaust: true }),
  card("barnacle-hull", "Barnacle Hull", 1, "power", "uncommon", "self",
    "POWER: Gain 3 Thorns for this combat.", "POWER: Gain 5 Thorns for this combat.",
    [{ kind: "power", powerId: "barnacle-hull" }, { kind: "thorns", amount: 3 }],
    [{ kind: "power", powerId: "barnacle-hull" }, { kind: "thorns", amount: 5 }]),
  card("salt-rain", "Salt Rain", 2, "power", "uncommon", "self",
    "POWER: At the start of your turn, apply 2 Brine to ALL enemies.",
    "POWER: At the start of your turn, apply 3 Brine to ALL enemies.",
    [{ kind: "power", powerId: "salt-rain", amount: 2 }],
    [{ kind: "power", powerId: "salt-rain", amount: 3 }]),
  card("lantern-heart", "Lantern Heart", 1, "power", "uncommon", "self",
    "POWER: Heal 2 HP at the start of your turn.",
    "POWER: Heal 3 HP at the start of your turn.",
    [{ kind: "power", powerId: "lantern-heart", amount: 2 }],
    [{ kind: "power", powerId: "lantern-heart", amount: 3 }]),

  // ---- Rare ----
  card("drown-the-ledger", "Drown the Ledger", 3, "attack", "rare", "all",
    "Deal 14 damage to ALL enemies. Apply 3 Brine to ALL. Exhaust.",
    "Deal 18 damage to ALL enemies. Apply 4 Brine to ALL. Exhaust.",
    [{ kind: "damage", amount: 14 }, { kind: "brine", amount: 3 }],
    [{ kind: "damage", amount: 18 }, { kind: "brine", amount: 4 }], { exhaust: true }),
  card("final-crossing", "The Final Crossing", 2, "attack", "rare", "enemy",
    "TIDE: Deal 18 damage. Tide bonus +10.", "TIDE: Deal 24 damage. Tide bonus +12.",
    [{ kind: "damage", amount: 18, tideBonus: 10 }],
    [{ kind: "damage", amount: 24, tideBonus: 12 }], { tide: true }),
  card("river-remembers", "The River Remembers", 2, "skill", "rare", "enemy",
    "ECHO: Replay your last card at full strength. Draw 1.",
    "ECHO: Replay your last card at 120% strength. Draw 1.",
    [{ kind: "echo", scale: 1.0 }, { kind: "draw", amount: 1 }],
    [{ kind: "echo", scale: 1.2 }, { kind: "draw", amount: 1 }]),
  card("grand-tide", "Grand Tide", 2, "skill", "rare", "self",
    "Gain 2 energy. Draw 2 cards. Exhaust.", "Gain 2 energy. Draw 3 cards. Exhaust.",
    [{ kind: "energy", amount: 2 }, { kind: "draw", amount: 2 }],
    [{ kind: "energy", amount: 2 }, { kind: "draw", amount: 3 }], { exhaust: true }),
  card("promise-kept", "A Promise Kept", 1, "skill", "rare", "self",
    "ANCHOR. Heal 6 HP. Gain 6 Guard. Exhaust.",
    "ANCHOR. Heal 9 HP. Gain 9 Guard. Exhaust.",
    [{ kind: "heal", amount: 6 }, { kind: "block", amount: 6 }],
    [{ kind: "heal", amount: 9 }, { kind: "block", amount: 9 }],
    { anchor: true, exhaust: true }),
  card("rising-ledger", "Rising Ledger", 2, "power", "rare", "self",
    "POWER: Gain 1 Might at the start of your turn.",
    "POWER: Gain 1 Might now and at the start of your turn.",
    [{ kind: "power", powerId: "rising-ledger", amount: 1 }],
    [{ kind: "power", powerId: "rising-ledger", amount: 1 }, { kind: "might", amount: 1 }]),
  card("echo-bell", "Echo Bell", 1, "power", "rare", "self",
    "POWER: Draw 1 extra card each turn.", "POWER: Draw 1 extra card each turn. Gain 1 energy now.",
    [{ kind: "power", powerId: "echo-bell", amount: 1 }],
    [{ kind: "power", powerId: "echo-bell", amount: 1 }, { kind: "energy", amount: 1 }]),
  card("storm-harbour", "Storm Harbour", 2, "skill", "rare", "self",
    "Gain 14 Guard. Gain 2 Thorns.", "Gain 18 Guard. Gain 3 Thorns.",
    [{ kind: "block", amount: 14 }, { kind: "thorns", amount: 2 }],
    [{ kind: "block", amount: 18 }, { kind: "thorns", amount: 3 }]),
  card("name-erased", "Name Erased", 1, "attack", "rare", "enemy",
    "Deal 8 damage. If the enemy has Brine, deal 8 more.",
    "Deal 11 damage. If the enemy has Brine, deal 11 more.",
    [{ kind: "damage", amount: 8 }, { kind: "damageIfBrine", amount: 8 }],
    [{ kind: "damage", amount: 11 }, { kind: "damageIfBrine", amount: 11 }]),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK_IDS = [
  "oar-strike", "oar-strike", "oar-strike", "oar-strike",
  "brace-hull", "brace-hull", "brace-hull",
  "current-slash", "salt-cut", "pay-in-copper",
];

let nextCardUid = 1;
export function makeCardInstance(cardId, upgraded = false) {
  return { uid: nextCardUid++, cardId, upgraded: Boolean(upgraded) };
}

export function cardDef(instance) {
  return CARD_BY_ID[instance.cardId];
}

export function cardDisplayName(instance) {
  const def = cardDef(instance);
  return instance.upgraded ? `${def.name}+` : def.name;
}

export function cardEffects(instance) {
  const def = cardDef(instance);
  return instance.upgraded ? def.upEffects : def.effects;
}

export function cardText(instance) {
  const def = cardDef(instance);
  return instance.upgraded ? def.upText : def.text;
}

// Draft pool weighted by rarity; starter-only basics stay out of rewards.
export function draftPool() {
  return CARDS.filter((c) => !["oar-strike", "brace-hull"].includes(c.id));
}

export function rollDraftOptions(rng, count = 3, rareBoost = 0) {
  const pool = draftPool();
  const options = [];
  const used = new Set();
  let guard = 0;
  while (options.length < count && guard < 200) {
    guard += 1;
    const roll = rng.float();
    const rarity = roll < 0.08 + rareBoost ? "rare" : roll < 0.42 + rareBoost ? "uncommon" : "common";
    const candidates = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!candidates.length) continue;
    const chosen = rng.pick(candidates);
    used.add(chosen.id);
    options.push(chosen.id);
  }
  return options;
}
