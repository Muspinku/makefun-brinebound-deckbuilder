// Relics (passive treasures) and flasks (single-use potions).
// Relic hooks are checked by name in combat.js / main.js.

export const RELICS = [
  { id: "brass-compass", icon: "🧭", name: "Brass Compass", text: "Start each combat with 6 Guard." },
  { id: "widows-coin", icon: "🪙", name: "Widow's Coin", text: "Gain 25% more gold from battles." },
  { id: "salt-heart", icon: "🧂", name: "Salt Heart", text: "Heal 4 HP after each battle." },
  { id: "tide-bell", icon: "🔔", name: "Tide Bell", text: "Your first Skill each turn also grants 3 Guard." },
  { id: "extra-oar", icon: "🛶", name: "Extra Oar", text: "Draw 1 extra card on the first turn of combat." },
  { id: "iron-anchor", icon: "⚓", name: "Iron Anchor", text: "Gain 2 Thorns in every combat." },
  { id: "memory-jar", icon: "🫙", name: "Memory Jar", text: "Start each combat with 1 Might." },
  { id: "ferrymans-gloves", icon: "🧤", name: "Ferryman's Gloves", text: "Tide bonuses are +2 stronger." },
  { id: "deep-pockets", icon: "👝", name: "Deep Pockets", text: "Shop prices are 20% lower." },
  { id: "lantern-oil", icon: "🏮", name: "Lantern Oil", text: "Heal 10 HP when you enter a new act." },
  { id: "cracked-hull-plate", icon: "🛡", name: "Cracked Hull Plate", text: "+10 Max HP. Heal 10 HP now." },
  { id: "ledger-seal", icon: "📜", name: "Ledger Seal", text: "Drafts offer a 4th card choice." },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export function rollRelicOptions(rng, ownedIds, count = 1) {
  const pool = RELICS.filter((r) => !ownedIds.includes(r.id));
  return rng.sample(pool, count).map((r) => r.id);
}

export const FLASKS = [
  { id: "flask-ember", icon: "🔥", name: "Ember Flask", text: "Deal 12 damage to a random enemy." },
  { id: "flask-mist", icon: "🌫", name: "Mist Flask", text: "Gain 12 Guard." },
  { id: "flask-tide", icon: "🌊", name: "Tide Flask", text: "Gain 2 energy and draw 2 cards." },
  { id: "flask-mending", icon: "💚", name: "Mending Flask", text: "Heal 14 HP." },
];

export const FLASK_BY_ID = Object.fromEntries(FLASKS.map((f) => [f.id, f]));
