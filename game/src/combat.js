// Pure combat rules. No DOM, no audio: functions mutate run state and
// return event names ("hit", "block", ...) that main.js turns into sound
// and animation. This is what test-headless.mjs exercises.
import { ENERGY_PER_TURN, HAND_SIZE, MAX_HAND_SIZE } from "./config.js";
import { cardDef, cardEffects } from "./cards.js";
import { ENEMY_BY_ID } from "./enemies.js";

let nextEnemyUid = 1;
let nextFloaterId = 1;

function freshStatus() {
  return { brine: 0, exposed: 0, weakened: 0, might: 0, thorns: 0 };
}

export function isTideActive(combat) {
  return Boolean(combat && combat.skillPlayedThisTurn);
}

function addFloater(combat, text, kind, targetUid) {
  combat.floaters.push({ id: nextFloaterId++, text, kind, targetUid });
  if (combat.floaters.length > 10) combat.floaters.splice(0, combat.floaters.length - 10);
}

function computeIntent(state, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  const raw = def.pattern[enemy.patternIdx % def.pattern.length];
  const intent = { ...raw };
  const dmgScale = state.difficulty.enemyDamageScale * (enemy.elite ? 1.15 : 1);
  if (intent.kind === "attack") intent.amount = Math.max(1, Math.round(intent.amount * dmgScale));
  if (intent.kind === "block" || intent.kind === "heal") {
    intent.amount = Math.round(intent.amount * state.difficulty.enemyHpScale);
  }
  return intent;
}

function makeEnemy(state, defId, elite) {
  const def = ENEMY_BY_ID[defId];
  const hpScale = state.difficulty.enemyHpScale * (elite ? 1.3 : 1);
  const maxHp = Math.round(def.hp * hpScale);
  const enemy = {
    uid: nextEnemyUid++,
    defId,
    name: def.name,
    glyph: def.glyph,
    tint: def.tint,
    hp: maxHp,
    maxHp,
    block: 0,
    status: freshStatus(),
    patternIdx: 0,
    elite: Boolean(elite),
    intent: null,
    flash: 0,
  };
  enemy.intent = computeIntent(state, enemy);
  return enemy;
}

export function createCombat(state, enemyIds, nodeType) {
  const elite = nodeType === "elite";
  const combat = {
    enemies: enemyIds.map((id) => makeEnemy(state, id, elite && enemyIds.length === 1)),
    hand: [],
    drawPile: state.rng.shuffle(state.deck.slice()),
    discardPile: [],
    exhaustPile: [],
    energy: ENERGY_PER_TURN,
    maxEnergy: ENERGY_PER_TURN,
    guard: 0,
    playerStatus: freshStatus(),
    powers: [],
    turn: 1,
    skillPlayedThisTurn: false,
    tideBellUsedThisTurn: false,
    lastPlayed: null,
    selectedUid: null,
    floaters: [],
    log: [],
    over: null,
    nodeType,
  };
  state.combat = combat;
  state.combatNodeType = nodeType;

  if (state.relics.includes("brass-compass")) combat.guard += 6;
  if (state.relics.includes("iron-anchor")) combat.playerStatus.thorns += 2;
  if (state.relics.includes("memory-jar")) combat.playerStatus.might += 1;

  const openingDraw = HAND_SIZE + (state.relics.includes("extra-oar") ? 1 : 0);
  drawCards(state, openingDraw);
  logLine(combat, nodeType === "boss" ? "The river itself bars the way." : "A toll-keeper rises from the current.");
  return combat;
}

function logLine(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 5) combat.log.shift();
}

export function drawCards(state, count) {
  const combat = state.combat;
  for (let i = 0; i < count; i += 1) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = state.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      logLine(combat, "The discard pile swirls back into the deck.");
    }
    const drawn = combat.drawPile.pop();
    if (combat.hand.length >= MAX_HAND_SIZE) combat.discardPile.push(drawn);
    else combat.hand.push(drawn);
  }
}

function checkCombatEnd(state, events) {
  const combat = state.combat;
  if (combat.over) return;
  if (state.hp <= 0) {
    state.hp = 0;
    combat.over = "lose";
    events.push("lose");
  } else if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.over = "win";
    events.push("win");
  }
}

// Raw damage into an enemy, honouring Guard and Exposed. Returns HP lost.
export function damageEnemy(state, enemy, rawAmount, events, label) {
  const combat = state.combat;
  if (enemy.hp <= 0 || rawAmount <= 0) return 0;
  let amount = rawAmount;
  if (enemy.status.exposed > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const hpLost = amount - blocked;
  enemy.hp = Math.max(0, enemy.hp - hpLost);
  enemy.flash += 1;
  if (blocked > 0) addFloater(combat, `🛡 ${blocked}`, "blocked", enemy.uid);
  if (hpLost > 0) addFloater(combat, `-${hpLost}`, "damage", enemy.uid);
  if (label) logLine(combat, label);
  events.push(blocked >= amount ? "block" : "hit");
  if (enemy.hp <= 0) {
    state.stats.kills += 1;
    addFloater(combat, "SUNK", "sunk", enemy.uid);
    events.push("die");
    logLine(combat, `${enemy.name} slips beneath the surface.`);
  }
  checkCombatEnd(state, events);
  return hpLost;
}

// Raw damage into the player, honouring Guard and Exposed.
export function damagePlayer(state, rawAmount, events, sourceName) {
  const combat = state.combat;
  if (rawAmount <= 0 || combat.over) return 0;
  let amount = rawAmount;
  if (combat.playerStatus.exposed > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(combat.guard, amount);
  combat.guard -= blocked;
  const hpLost = amount - blocked;
  state.hp = Math.max(0, state.hp - hpLost);
  if (blocked > 0) addFloater(combat, `🛡 ${blocked}`, "blocked", "player");
  if (hpLost > 0) addFloater(combat, `-${hpLost}`, "player-damage", "player");
  events.push(blocked >= amount ? "block" : "hurt");
  if (sourceName) logLine(combat, `${sourceName} hits you for ${amount}.`);
  checkCombatEnd(state, events);
  return hpLost;
}

function healPlayer(state, amount, events) {
  const healed = Math.min(state.maxHp - state.hp, amount);
  if (healed > 0) {
    state.hp += healed;
    addFloater(state.combat, `+${healed} HP`, "heal", "player");
    events.push("heal");
  }
  return healed;
}

function aliveEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

function targetsFor(state, def, targetUid) {
  const combat = state.combat;
  if (def.target === "all") return aliveEnemies(combat);
  if (def.target === "enemy") {
    const chosen = combat.enemies.find((e) => e.uid === targetUid && e.hp > 0);
    return chosen ? [chosen] : aliveEnemies(combat).slice(0, 1);
  }
  return [];
}

// Execute one effect list. `scale` is used by ECHO replays.
function executeEffects(state, effects, def, targetUid, events, scale = 1) {
  const combat = state.combat;
  const tideBonusScale = state.relics.includes("ferrymans-gloves") ? 2 : 0;
  for (const effect of effects) {
    if (combat.over) return;
    const targets = targetsFor(state, def, targetUid);
    switch (effect.kind) {
      case "damage": {
        let base = effect.amount;
        if (effect.tideBonus && isTideActive(combat)) base += effect.tideBonus + tideBonusScale;
        base = Math.max(0, Math.round(base * scale)) + combat.playerStatus.might;
        if (combat.playerStatus.weakened > 0) base = Math.floor(base * 0.75);
        const hits = effect.hits || 1;
        for (const target of targets) {
          for (let hit = 0; hit < hits; hit += 1) {
            if (target.hp <= 0 || combat.over) break;
            const lost = damageEnemy(state, target, base, events);
            if (effect.lifesteal && lost > 0) healPlayer(state, Math.floor(lost * effect.lifesteal), events);
          }
        }
        break;
      }
      case "damageIfBrine": {
        for (const target of targets) {
          if (target.status.brine > 0) {
            damageEnemy(state, target, Math.round(effect.amount * scale), events);
          }
        }
        break;
      }
      case "goldOnKill": {
        if (targets.length && targets.every((t) => t.hp <= 0)) {
          state.gold += effect.amount;
          addFloater(combat, `+${effect.amount} gold`, "gold", "player");
          events.push("coin");
        }
        break;
      }
      case "block": {
        let amount = effect.amount;
        if (effect.tideBonus && isTideActive(combat)) amount += effect.tideBonus + tideBonusScale;
        combat.guard += Math.round(amount * scale);
        addFloater(combat, `🛡 +${Math.round(amount * scale)}`, "guard", "player");
        events.push("block");
        break;
      }
      case "draw": drawCards(state, Math.max(1, Math.round(effect.amount * scale))); break;
      case "energy": combat.energy += Math.round(effect.amount * scale); events.push("energy"); break;
      case "heal": healPlayer(state, Math.round(effect.amount * scale), events); break;
      case "selfDamage": damagePlayer(state, effect.amount, events, "The memory costs you"); break;
      case "brine":
      case "exposed":
      case "weakened": {
        for (const target of targets) {
          target.status[effect.kind] += Math.max(1, Math.round(effect.amount * scale));
          addFloater(combat, `${effect.kind} +${effect.amount}`, "status", target.uid);
        }
        events.push("status");
        break;
      }
      case "might":
        combat.playerStatus.might += effect.amount;
        addFloater(combat, `Might +${effect.amount}`, "status", "player");
        events.push("power");
        break;
      case "thorns":
        combat.playerStatus.thorns += effect.amount;
        addFloater(combat, `Thorns +${effect.amount}`, "status", "player");
        events.push("power");
        break;
      case "power": {
        const existing = combat.powers.find((p) => p.powerId === effect.powerId);
        if (existing) existing.amount += effect.amount || 1;
        else combat.powers.push({ powerId: effect.powerId, amount: effect.amount || 1 });
        events.push("power");
        break;
      }
      case "echo": {
        const last = combat.lastPlayed;
        if (!last) {
          logLine(combat, "The echo finds nothing to repeat.");
          break;
        }
        logLine(combat, `Echo: ${last.name} sounds again.`);
        executeEffects(state, last.effects, last.def, targetUid, events, effect.scale);
        break;
      }
      default: break;
    }
  }
}

export function canPlayCard(state, instance) {
  const combat = state.combat;
  if (!combat || combat.over) return { ok: false, reason: "No combat" };
  const def = cardDef(instance);
  if (def.cost > combat.energy) return { ok: false, reason: "Not enough energy" };
  if (def.target === "enemy" && !aliveEnemies(combat).length) return { ok: false, reason: "No target" };
  return { ok: true };
}

export function playCard(state, uid, targetUid) {
  const combat = state.combat;
  const events = [];
  const index = combat.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return { ok: false, reason: "Card not in hand", events };
  const instance = combat.hand[index];
  const def = cardDef(instance);
  const check = canPlayCard(state, instance);
  if (!check.ok) return { ok: false, reason: check.reason, events };
  if (def.target === "enemy") {
    const target = combat.enemies.find((e) => e.uid === targetUid && e.hp > 0);
    if (!target) return { ok: false, reason: "Choose a target", events, needsTarget: true };
  }

  combat.hand.splice(index, 1);
  combat.energy -= def.cost;
  combat.selectedUid = null;
  state.stats.cardsPlayed += 1;
  events.push("card");
  logLine(combat, `You play ${def.name}${instance.upgraded ? "+" : ""}.`);

  const effects = cardEffects(instance);
  const isEcho = effects.some((e) => e.kind === "echo");
  executeEffects(state, effects, def, targetUid, events);

  // Tide lights up AFTER a Skill resolves, for the next card this turn.
  if (def.type === "skill") {
    if (state.relics.includes("tide-bell") && !combat.tideBellUsedThisTurn) {
      combat.guard += 3;
      combat.tideBellUsedThisTurn = true;
      addFloater(combat, "🔔 +3 Guard", "guard", "player");
    }
    combat.skillPlayedThisTurn = true;
  }
  if (!isEcho) {
    combat.lastPlayed = { name: def.name, def, effects };
  }

  if (def.exhaust) combat.exhaustPile.push(instance);
  else combat.discardPile.push(instance);
  checkCombatEnd(state, events);
  return { ok: true, events };
}

export function useFlask(state, flaskId) {
  const combat = state.combat;
  const events = [];
  if (!combat || combat.over) return { ok: false, events };
  const index = state.flasks.indexOf(flaskId);
  if (index < 0) return { ok: false, events };
  state.flasks.splice(index, 1);
  events.push("flask");
  if (flaskId === "flask-ember") {
    const target = state.rng.pick(aliveEnemies(combat));
    if (target) damageEnemy(state, target, 12, events, "The ember flask bursts.");
  } else if (flaskId === "flask-mist") {
    combat.guard += 12;
    addFloater(combat, "🛡 +12", "guard", "player");
  } else if (flaskId === "flask-tide") {
    combat.energy += 2;
    drawCards(state, 2);
  } else if (flaskId === "flask-mending") {
    healPlayer(state, 14, events);
  }
  checkCombatEnd(state, events);
  return { ok: true, events };
}

function decayTimedStatuses(status) {
  if (status.exposed > 0) status.exposed -= 1;
  if (status.weakened > 0) status.weakened -= 1;
}

function enemyActs(state, enemy, events) {
  const combat = state.combat;
  const intent = enemy.intent;
  enemy.block = 0; // Guard from last turn lapses as its turn begins.
  switch (intent.kind) {
    case "attack": {
      let amount = intent.amount + enemy.status.might;
      if (enemy.status.weakened > 0) amount = Math.floor(amount * 0.75);
      const hits = intent.hits || 1;
      for (let hit = 0; hit < hits; hit += 1) {
        if (combat.over || enemy.hp <= 0) break;
        damagePlayer(state, amount, events, enemy.name);
        if (combat.playerStatus.thorns > 0 && enemy.hp > 0) {
          damageEnemy(state, enemy, combat.playerStatus.thorns, events);
        }
      }
      break;
    }
    case "block":
      enemy.block += intent.amount;
      addFloater(combat, `🛡 +${intent.amount}`, "guard", enemy.uid);
      events.push("block");
      logLine(combat, `${enemy.name} braces behind the toll-gate.`);
      break;
    case "buff":
      enemy.status.might += intent.amount;
      addFloater(combat, `Might +${intent.amount}`, "status", enemy.uid);
      events.push("power");
      break;
    case "debuff":
      combat.playerStatus[intent.status] += intent.amount;
      addFloater(combat, `${intent.status} +${intent.amount}`, "status", "player");
      events.push("status");
      logLine(combat, `${enemy.name} marks you: ${intent.status}.`);
      break;
    case "summon": {
      if (aliveEnemies(combat).length < 3) {
        const summoned = makeEnemy(state, intent.summonId, false);
        combat.enemies.push(summoned);
        logLine(combat, `${enemy.name} rings for ${summoned.name}.`);
        events.push("summon");
      } else {
        enemy.block += 8;
      }
      break;
    }
    case "charge":
      addFloater(combat, "◉ CHARGING", "status", enemy.uid);
      logLine(combat, `${enemy.name} gathers the whole river behind one blow.`);
      events.push("charge");
      break;
    case "heal": {
      const healed = Math.min(enemy.maxHp - enemy.hp, intent.amount);
      enemy.hp += healed;
      addFloater(combat, `+${healed} HP`, "heal", enemy.uid);
      events.push("heal");
      break;
    }
    default: break;
  }
  enemy.patternIdx += 1;
  enemy.intent = computeIntent(state, enemy);
}

export function beginPlayerTurn(state, events) {
  const combat = state.combat;
  combat.turn += 1;
  combat.energy = combat.maxEnergy;
  combat.guard = 0;
  combat.skillPlayedThisTurn = false;
  combat.tideBellUsedThisTurn = false;
  combat.selectedUid = null;

  for (const power of combat.powers) {
    if (power.powerId === "salt-rain") {
      for (const enemy of aliveEnemies(combat)) enemy.status.brine += power.amount;
      logLine(combat, "Salt rain stings every toll-keeper.");
    } else if (power.powerId === "lantern-heart") {
      healPlayer(state, power.amount, events);
    } else if (power.powerId === "rising-ledger") {
      combat.playerStatus.might += power.amount;
      addFloater(combat, `Might +${power.amount}`, "status", "player");
    }
  }
  const extraDraw = combat.powers
    .filter((p) => p.powerId === "echo-bell")
    .reduce((sum, p) => sum + p.amount, 0);
  drawCards(state, HAND_SIZE + extraDraw);
  checkCombatEnd(state, events);
}

export function endPlayerTurn(state) {
  const combat = state.combat;
  const events = [];
  if (!combat || combat.over) return { ok: false, events };

  // Discard the hand, except ANCHOR cards which stay aboard.
  const kept = [];
  for (const instance of combat.hand) {
    if (cardDef(instance).anchor) kept.push(instance);
    else combat.discardPile.push(instance);
  }
  combat.hand = kept;
  combat.selectedUid = null;
  decayTimedStatuses(combat.playerStatus);
  events.push("end-turn");

  for (const enemy of combat.enemies.slice()) {
    if (combat.over) break;
    if (enemy.hp <= 0) continue;
    // Brine bites at the start of the enemy's turn, then fades by one.
    if (enemy.status.brine > 0) {
      const brineDamage = enemy.status.brine;
      enemy.status.brine -= 1;
      damageEnemy(state, enemy, brineDamage, events, `Brine eats at ${enemy.name}.`);
      if (enemy.hp <= 0 || combat.over) continue;
    }
    enemyActs(state, enemy, events);
    decayTimedStatuses(enemy.status);
  }

  if (!combat.over) beginPlayerTurn(state, events);
  checkCombatEnd(state, events);
  return { ok: true, events };
}
