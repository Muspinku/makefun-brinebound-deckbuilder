// Foe catalogue: 14 original toll-keepers of the flooded river.
// Each foe follows a readable intent pattern (never purely random), so the
// player can plan around what is shown above its head.
//
// Intent kinds: attack {amount, hits}, block {amount}, buff {amount=Might},
// debuff {status, amount}, summon {summonId}, charge {then attack next},
// heal {amount}, multi {attack + block}.

function foe(id, name, act, hp, glyph, tint, pattern, flavour) {
  return { id, name, act, hp, glyph, tint, pattern, flavour };
}

export const ENEMIES = [
  // ---- Act 1: The Shallows ----
  foe("coin-biter", "Coin Biter", 1, 28, "◉", "#e07856",
    [{ kind: "attack", amount: 6 }, { kind: "attack", amount: 7 }, { kind: "block", amount: 6 }],
    "It only accepts exact change."),
  foe("drowned-clerk", "Drowned Clerk", 1, 34, "▤", "#7fb3a8",
    [{ kind: "debuff", status: "weakened", amount: 1 }, { kind: "attack", amount: 8 }, { kind: "block", amount: 8 }],
    "Still stamping forms, a century under."),
  foe("lantern-moth", "Lantern Moth", 1, 24, "✧", "#e8c476",
    [{ kind: "attack", amount: 4, hits: 2 }, { kind: "buff", amount: 1 }, { kind: "attack", amount: 5, hits: 2 }],
    "It mistakes your lantern for a small sun."),
  foe("silt-hound", "Silt Hound", 1, 38, "♞", "#9a8f7a",
    [{ kind: "attack", amount: 9 }, { kind: "attack", amount: 6 }, { kind: "attack", amount: 11 }],
    "It fetches whatever the river drops. Including you."),
  foe("toll-widow", "The Toll Widow", 1, 82, "♜", "#c95d63",
    [{ kind: "attack", amount: 10 }, { kind: "block", amount: 12 }, { kind: "debuff", status: "exposed", amount: 1 }, { kind: "attack", amount: 7, hits: 2 }],
    "Act 1 boss. Her husband set the tolls. She collects them."),
  // ---- Act 2: The Drowned Market ----
  foe("ledger-wraith", "Ledger Wraith", 2, 46, "☰", "#8fd0c5",
    [{ kind: "debuff", status: "exposed", amount: 1 }, { kind: "attack", amount: 11 }, { kind: "attack", amount: 8 }, { kind: "block", amount: 10 }],
    "Every debt you owe is written on its skin."),
  foe("brass-diver", "Brass Diver", 2, 58, "⬢", "#d9a441",
    [{ kind: "block", amount: 12 }, { kind: "attack", amount: 12 }, { kind: "charge", amount: 0 }, { kind: "attack", amount: 20 }],
    "The helmet is empty. The hands are not."),
  foe("choir-of-reeds", "Choir of Reeds", 2, 42, "♫", "#6fa287",
    [{ kind: "buff", amount: 1 }, { kind: "attack", amount: 6, hits: 2 }, { kind: "debuff", status: "weakened", amount: 1 }],
    "They sing the names of the unferried."),
  foe("vault-keeper", "Vault Keeper", 2, 66, "⚿", "#b08968",
    [{ kind: "block", amount: 14 }, { kind: "attack", amount: 13 }, { kind: "heal", amount: 8 }, { kind: "attack", amount: 10 }],
    "Guarding a vault that flooded before it was built."),
  foe("mother-of-tolls", "Mother of Tolls", 2, 128, "♛", "#e07856",
    [{ kind: "summon", summonId: "coin-biter" }, { kind: "attack", amount: 14 }, { kind: "block", amount: 16 }, { kind: "attack", amount: 9, hits: 2 }, { kind: "debuff", status: "weakened", amount: 1 }],
    "Act 2 boss. Every coin on the river was hers first."),
  // ---- Act 3: The Deep Ledger ----
  foe("name-eater", "Name Eater", 3, 62, "∅", "#a78bca",
    [{ kind: "debuff", status: "exposed", amount: 2 }, { kind: "attack", amount: 15 }, { kind: "attack", amount: 10, hits: 2 }],
    "It chews slowly, so you forget gradually."),
  foe("abyssal-registrar", "Abyssal Registrar", 3, 78, "§", "#5e8ca8",
    [{ kind: "block", amount: 16 }, { kind: "attack", amount: 16 }, { kind: "buff", amount: 2 }, { kind: "attack", amount: 12, hits: 2 }],
    "Your crossing was denied before you were born."),
  foe("hollow-ferryman", "The Hollow Ferryman", 3, 88, "♟", "#4a6fa5",
    [{ kind: "attack", amount: 14 }, { kind: "charge", amount: 0 }, { kind: "attack", amount: 24 }, { kind: "block", amount: 14 }],
    "He rows the route you abandoned."),
  foe("the-flood-itself", "THE FLOOD ITSELF", 3, 190, "≋", "#2ec4b6",
    [{ kind: "attack", amount: 16 }, { kind: "debuff", status: "exposed", amount: 1 }, { kind: "attack", amount: 10, hits: 3 }, { kind: "block", amount: 20 }, { kind: "charge", amount: 0 }, { kind: "attack", amount: 30 }],
    "Final boss. The river, standing up to collect."),
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export const ACT_BOSS_ID = { 1: "toll-widow", 2: "mother-of-tolls", 3: "the-flood-itself" };
export const ACT_NAMES = { 1: "The Shallows", 2: "The Drowned Market", 3: "The Deep Ledger" };

const BATTLE_POOLS = {
  1: [["coin-biter"], ["drowned-clerk"], ["lantern-moth", "coin-biter"], ["silt-hound"], ["lantern-moth", "lantern-moth"]],
  2: [["ledger-wraith"], ["brass-diver"], ["choir-of-reeds", "coin-biter"], ["vault-keeper"], ["ledger-wraith", "lantern-moth"]],
  3: [["name-eater"], ["abyssal-registrar"], ["hollow-ferryman"], ["name-eater", "choir-of-reeds"], ["abyssal-registrar", "ledger-wraith"]],
};

const ELITE_POOLS = {
  1: [["silt-hound", "drowned-clerk"]],
  2: [["vault-keeper", "choir-of-reeds"]],
  3: [["hollow-ferryman", "name-eater"]],
};

export function rollEncounter(rng, act, nodeType) {
  if (nodeType === "boss") return [ACT_BOSS_ID[act]];
  const pool = nodeType === "elite" ? ELITE_POOLS[act] : BATTLE_POOLS[act];
  return rng.pick(pool).slice();
}

export function intentLabel(intent) {
  if (!intent) return "";
  switch (intent.kind) {
    case "attack":
      return intent.hits > 1 ? `⚔ ${intent.amount}×${intent.hits}` : `⚔ ${intent.amount}`;
    case "block": return `🛡 +${intent.amount}`;
    case "buff": return `⬆ Might +${intent.amount}`;
    case "debuff": return intent.status === "exposed" ? "◎ Expose you" : "◐ Weaken you";
    case "summon": return "✚ Summoning";
    case "charge": return "◉ Charging…";
    case "heal": return `✚ Heal ${intent.amount}`;
    default: return "?";
  }
}

export function intentHint(intent) {
  if (!intent) return "";
  switch (intent.kind) {
    case "attack": return `Will attack for ${intent.amount}${intent.hits > 1 ? `, ${intent.hits} times` : ""}`;
    case "block": return `Will gain ${intent.amount} Guard`;
    case "buff": return `Will gain ${intent.amount} Might`;
    case "debuff": return intent.status === "exposed" ? "Will Expose you (+50% damage taken)" : "Will Weaken you (−25% damage dealt)";
    case "summon": return "Will summon an ally";
    case "charge": return "Charging a heavy blow";
    case "heal": return `Will heal ${intent.amount} HP`;
    default: return "";
  }
}
