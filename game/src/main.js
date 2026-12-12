// Glue: owns the run state, routes every player action, and re-renders.
// Rules live in combat.js, pictures in render.js, sound in audio.js.
import { DIFFICULTIES, REWARD_GOLD, REST_HEAL_FRACTION, SHOP_PRICES } from "./config.js";
import { CARD_BY_ID, makeCardInstance, rollDraftOptions } from "./cards.js";
import { createCombat, endPlayerTurn, playCard, useFlask } from "./combat.js";
import { rollEncounter } from "./enemies.js";
import { reachableNodeIds } from "./map-gen.js";
import { FLASKS, rollRelicOptions } from "./relics.js";
import { advanceToNextAct, createRun, rollEvent } from "./state.js";
import { renderAll } from "./render.js";
import { bindKeyboard } from "./input.js";
import { applyShotMode } from "./shots.js";
import { ensureAudio, playEvents, playSound, setMuted } from "./audio.js";

const params = new URLSearchParams(window.location.search);
let state = prepare(createRun({ seed: params.get("seed") || undefined }));
const ui = { shakeUid: null, hoverUid: null };
let transitionPending = false;
let toastTimer = null;
let floaterTimer = null;

function prepare(runState) {
  runState.difficultyOptions = DIFFICULTIES;
  runState.restMode = null;
  runState.eventResult = "";
  return runState;
}

function render() {
  ui.hoverUid = state.shotHoverUid || null;
  renderAll(state, handlers, ui);
}

function toast(message) {
  state.message = message;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { state.message = ""; render(); }, 2600);
}

function afterCombatAction(events) {
  playEvents(events);
  render();
  clearTimeout(floaterTimer);
  floaterTimer = setTimeout(() => {
    if (state.combat) { state.combat.floaters = []; render(); }
  }, 1100);
  const combat = state.combat;
  if (!combat || !combat.over || transitionPending) return;
  transitionPending = true;
  const runAtTransition = state;
  setTimeout(() => {
    transitionPending = false;
    if (state !== runAtTransition || state.combat !== combat) return;
    if (combat.over === "lose") finishRun(false);
    else claimCombatRewards();
  }, 1000);
}

function finishRun(won) {
  state.stats.finishedAt = Date.now();
  state.screen = won ? "win" : "lose";
  playSound(won ? "win" : "lose");
  try {
    const best = JSON.parse(window.localStorage.getItem("brinebound-best") || "null");
    const score = state.floor * 10 + state.stats.kills;
    if (!best || score > best.score) {
      window.localStorage.setItem("brinebound-best", JSON.stringify({ score, won, seed: state.seed }));
    }
  } catch { /* storage may be unavailable in sandboxes; the run still counts */ }
  render();
}

function claimCombatRewards() {
  const nodeType = state.combatNodeType;
  state.stats.battlesWon += 1;
  if (state.relics.includes("salt-heart")) {
    state.hp = Math.min(state.maxHp, state.hp + 4);
  }
  if (nodeType === "boss" && state.act >= 3) {
    finishRun(true);
    return;
  }
  const [goldMin, goldMax] = REWARD_GOLD[nodeType] || REWARD_GOLD.battle;
  let goldEarned = state.rng.int(goldMin, goldMax);
  if (state.relics.includes("widows-coin")) goldEarned = Math.round(goldEarned * 1.25);
  state.gold += goldEarned;

  let relicId = null;
  if (nodeType === "elite" || nodeType === "boss") {
    const rolled = rollRelicOptions(state.rng, state.relics, 1);
    if (rolled.length) {
      relicId = rolled[0];
      grantRelic(relicId);
    }
  }
  const draftCount = state.relics.includes("ledger-seal") ? 4 : 3;
  const rareBoost = nodeType === "boss" ? 0.25 : nodeType === "elite" ? 0.12 : 0;
  state.draft = {
    title: nodeType === "boss" ? "The act boss sinks — claim your toll"
      : nodeType === "elite" ? "The elite keeper sinks — claim your toll"
        : "The toll-keeper sinks — claim your toll",
    goldEarned,
    options: rollDraftOptions(state.rng, draftCount, rareBoost),
    relicId,
    nextAct: nodeType === "boss",
  };
  state.screen = "draft";
  playSound("coin");
  render();
}

function grantRelic(relicId) {
  if (state.relics.includes(relicId)) return;
  state.relics.push(relicId);
  if (relicId === "cracked-hull-plate") {
    state.maxHp += 10;
    state.hp = Math.min(state.maxHp, state.hp + 10);
  }
}

function leaveDraft() {
  const nextAct = state.draft && state.draft.nextAct;
  state.draft = null;
  if (nextAct) advanceToNextAct(state);
  state.screen = "map";
  render();
}

function enterNode(nodeId) {
  const node = state.map.nodeById[nodeId];
  if (!node) return;
  const reachable = reachableNodeIds(state.map, state.currentNodeId, state.visitedNodeIds);
  if (!reachable.includes(nodeId)) return;
  state.currentNodeId = nodeId;
  state.visitedNodeIds.push(nodeId);
  state.floor += 1;
  playSound("click");

  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    createCombat(state, rollEncounter(state.rng, state.act, node.type), node.type);
    state.screen = "combat";
  } else if (node.type === "rest") {
    state.restMode = null;
    state.screen = "rest";
  } else if (node.type === "shop") {
    openShop();
    state.screen = "shop";
  } else if (node.type === "event") {
    state.event = rollEvent(state.rng);
    state.eventResult = "";
    state.screen = "event";
  } else if (node.type === "treasure") {
    const gold = state.rng.int(35, 60);
    state.gold += gold;
    const rolled = rollRelicOptions(state.rng, state.relics, 1);
    const relicId = rolled.length ? rolled[0] : null;
    if (relicId) grantRelic(relicId);
    state.treasure = { gold, relicId };
    state.screen = "treasure";
    playSound("coin");
  }
  render();
}

function openShop() {
  const discount = state.relics.includes("deep-pockets") ? 0.8 : 1;
  const price = (base) => Math.max(1, Math.round(base * discount));
  const cardIds = rollDraftOptions(state.rng, 3, 0.1);
  const relicRolled = rollRelicOptions(state.rng, state.relics, 1);
  state.shop = {
    mode: null,
    cards: cardIds.map((cardId) => ({
      cardId,
      price: price(CARD_BY_ID[cardId].rarity === "rare" ? SHOP_PRICES.rareCard : SHOP_PRICES.card),
      sold: false,
    })),
    relic: relicRolled.length ? { id: relicRolled[0], price: price(SHOP_PRICES.relic), sold: false } : null,
    flask: { id: state.rng.pick(FLASKS).id, price: price(SHOP_PRICES.flask), sold: false },
    removePrice: price(SHOP_PRICES.remove),
    healPrice: price(SHOP_PRICES.heal),
  };
}

function applyEventChoice(index) {
  const choice = state.event.choices[index];
  if (!choice) return;
  const rng = state.rng;
  let result = "";
  switch (choice.effect) {
    case "coffer-open":
      state.gold += 45; state.hp = Math.max(1, state.hp - 6);
      result = "Inside: 45 gold and a set of very small teeth. The lid takes its toll of 6 HP.";
      break;
    case "coffer-sing":
      state.hp = Math.min(state.maxHp, state.hp + 10);
      result = "You hum the third verse. The coffer sinks, satisfied, and the ache in your shoulders eases. +10 HP.";
      break;
    case "coffer-leave":
      result = "It bobs away, still humming. Some tolls are not yours to collect.";
      break;
    case "ghost-memory": {
      const options = rollDraftOptions(rng, 1, 0.3);
      state.deck.push(makeCardInstance(options[0]));
      result = `The ghost presses a memory into your ledger: ${CARD_BY_ID[options[0]].name} joins your deck.`;
      break;
    }
    case "ghost-free": {
      if (state.flasks.length < 3) {
        const flask = rng.pick(FLASKS);
        state.flasks.push(flask.id);
        result = `It crosses weeping with gratitude and leaves a ${flask.name} on the bench.`;
      } else {
        state.gold += 25;
        result = "Your flask belt is full, so it pays 25 gold it swore it did not have.";
      }
      break;
    }
    case "ghost-coin":
      state.gold += 30;
      result = "It counts out 30 gold from somewhere impossible, and will not meet your eye.";
      break;
    case "knot-untie": {
      if (state.deck.length > 5) {
        const removed = state.deck.splice(rng.int(0, state.deck.length - 1), 1)[0];
        result = `The knot loosens. ${CARD_BY_ID[removed.cardId].name} leaves your deck, and your name feels lighter.`;
      } else {
        result = "The knot will not loosen; your ledger is too thin to spare a page.";
      }
      break;
    }
    case "knot-tighten": {
      const candidates = state.deck.filter((c) => !c.upgraded);
      if (candidates.length) {
        const chosen = rng.pick(candidates);
        chosen.upgraded = true;
        result = `${CARD_BY_ID[chosen.cardId].name} is upgraded. The stone approves.`;
      } else {
        result = "Every page is already mended. The shrine has nothing to add.";
      }
      break;
    }
    case "knot-offer":
      if (state.gold >= 25) {
        state.gold -= 25;
        state.hp = Math.min(state.maxHp, state.hp + 14);
        result = "The offering vanishes into the knot-work. Warmth spreads through the hull. +14 HP.";
      } else {
        result = "You cannot afford the offering. The knots pretend not to notice.";
      }
      break;
    case "mirror-watch":
      state.maxHp += 8; state.hp += 8;
      result = "You row on in the reflection, stronger. +8 Max HP.";
      break;
    case "mirror-break": {
      state.hp = Math.max(1, state.hp - 8);
      const rolled = rollRelicOptions(rng, state.relics, 1);
      if (rolled.length) {
        grantRelic(rolled[0]);
        result = `The surface shatters upward. Among the shards: a relic. It costs 8 HP and a reflection.`;
      } else {
        state.gold += 50;
        result = "The surface shatters upward into 50 gold pieces. It costs 8 HP.";
      }
      break;
    }
    default:
      result = "The river keeps its counsel.";
  }
  state.eventResult = result;
  playSound("coin");
  render();
}

function tryPlayCard(uid) {
  const combat = state.combat;
  if (!combat || combat.over || transitionPending) return;
  const instance = combat.hand.find((c) => c.uid === uid);
  if (!instance) return;
  const def = CARD_BY_ID[instance.cardId];
  if (def.cost > combat.energy) {
    ui.shakeUid = uid;
    render();
    setTimeout(() => { ui.shakeUid = null; render(); }, 450);
    toast("Not enough energy for that card.");
    return;
  }
  if (def.target === "enemy") {
    combat.selectedUid = combat.selectedUid === uid ? null : uid;
    playSound("click");
    render();
    return;
  }
  const result = playCard(state, uid, null);
  if (result.ok) afterCombatAction(result.events);
  else toast(result.reason);
}

const handlers = {
  "begin": (data) => {
    ensureAudio();
    const seed = state.seed;
    state = prepare(createRun({ seed, difficultyId: data.difficulty }));
    state.screen = "map";
    playSound("click");
    render();
  },
  "node": (data) => { ensureAudio(); enterNode(data.nodeId); },
  "card": (data) => { ensureAudio(); tryPlayCard(Number(data.uid)); },
  "enemy": (data) => {
    ensureAudio();
    const combat = state.combat;
    if (!combat || combat.selectedUid === null) return;
    const result = playCard(state, combat.selectedUid, Number(data.uid));
    if (result.ok) afterCombatAction(result.events);
    else toast(result.reason);
  },
  "end-turn": () => {
    ensureAudio();
    if (state.screen !== "combat" || transitionPending) return;
    const result = endPlayerTurn(state);
    if (result.ok) afterCombatAction(result.events);
  },
  "flask": (data) => {
    ensureAudio();
    const flaskId = state.flasks[Number(data.index)];
    if (!flaskId || state.screen !== "combat") return;
    const result = useFlask(state, flaskId);
    if (result.ok) afterCombatAction(result.events);
  },
  "draft-pick": (data) => {
    // Card articles carry a negative staged uid; buttons carry the index.
    const index = data.index !== undefined ? Number(data.index) : -100 - Number(data.uid);
    const cardId = state.draft && state.draft.options[index];
    if (!cardId) return;
    state.deck.push(makeCardInstance(cardId));
    playSound("card");
    leaveDraft();
  },
  "draft-skip": () => leaveDraft(),
  "shop-buy-card": (data) => {
    const offer = state.shop.cards[Number(data.index)];
    if (!offer || offer.sold || state.gold < offer.price) return;
    state.gold -= offer.price;
    offer.sold = true;
    state.deck.push(makeCardInstance(offer.cardId));
    playSound("coin");
    render();
  },
  "shop-buy-relic": () => {
    const offer = state.shop.relic;
    if (!offer || offer.sold || state.gold < offer.price) return;
    state.gold -= offer.price;
    offer.sold = true;
    grantRelic(offer.id);
    playSound("coin");
    render();
  },
  "shop-buy-flask": () => {
    const offer = state.shop.flask;
    if (!offer || offer.sold || state.gold < offer.price || state.flasks.length >= 3) return;
    state.gold -= offer.price;
    offer.sold = true;
    state.flasks.push(offer.id);
    playSound("coin");
    render();
  },
  "shop-heal": () => {
    if (state.gold < state.shop.healPrice || state.hp >= state.maxHp) return;
    state.gold -= state.shop.healPrice;
    state.hp = Math.min(state.maxHp, state.hp + 18);
    playSound("heal");
    render();
  },
  "shop-remove-mode": () => { state.shop.mode = "remove"; render(); },
  "shop-cancel-mode": () => { state.shop.mode = null; render(); },
  "shop-remove-pick": (data) => {
    if (state.deck.length <= 5) return;
    if (state.gold < state.shop.removePrice) return;
    const index = state.deck.findIndex((c) => c.uid === Number(data.uid));
    if (index < 0) return;
    state.gold -= state.shop.removePrice;
    state.deck.splice(index, 1);
    state.shop.mode = null;
    playSound("coin");
    render();
  },
  "rest-heal": () => {
    const healed = Math.round(state.maxHp * REST_HEAL_FRACTION);
    state.hp = Math.min(state.maxHp, state.hp + healed);
    playSound("heal");
    state.screen = "map";
    render();
  },
  "rest-upgrade-mode": () => { state.restMode = "upgrade"; render(); },
  "rest-cancel-mode": () => { state.restMode = null; render(); },
  "rest-upgrade-pick": (data) => {
    const instance = state.deck.find((c) => c.uid === Number(data.uid));
    if (!instance || instance.upgraded) return;
    instance.upgraded = true;
    state.restMode = null;
    playSound("power");
    state.screen = "map";
    render();
  },
  "event-choice": (data) => applyEventChoice(Number(data.index)),
  "to-map": () => {
    state.restMode = null;
    state.eventResult = "";
    state.screen = "map";
    playSound("click");
    render();
  },
  "deck-view": () => { state.deckViewOpen = true; render(); },
  "help": () => { state.helpOpen = true; render(); },
  "close-overlay": () => { state.helpOpen = false; state.deckViewOpen = false; render(); },
  "mute": () => {
    ensureAudio();
    state.muted = setMuted(!state.muted);
    render();
  },
  "restart": () => restartRun(),
  "new-run": () => {
    state = prepare(createRun({ seed: params.get("seed") || undefined }));
    render();
  },
};

function restartRun() {
  if (state.screen === "title" || transitionPending) return;
  if (!window.confirm("Abandon this crossing and restart the run?")) return;
  const seed = state.seed;
  const difficultyId = state.difficulty.id;
  state = prepare(createRun({ seed, difficultyId }));
  state.screen = "map";
  render();
}

// Clicking empty water cancels a pending target selection, mirroring Esc.
// Card and enemy clicks stopPropagation in render.js, so anything that
// reaches the stage itself is genuinely background.
function cancelTargetingOnBackgroundClick() {
  const stage = document.getElementById("stage");
  stage.addEventListener("click", () => {
    if (state.screen === "combat" && state.combat && state.combat.selectedUid !== null) {
      state.combat.selectedUid = null;
      playSound("click");
      render();
    }
  });
  const handArea = document.getElementById("hand-area");
  handArea.addEventListener("click", (event) => {
    if (event.target === handArea && state.combat && state.combat.selectedUid !== null) {
      state.combat.selectedUid = null;
      render();
    }
  });
}
cancelTargetingOnBackgroundClick();

bindKeyboard({
  playHandSlot: (index) => {
    if (state.screen !== "combat" || !state.combat) return;
    ensureAudio();
    const instance = state.combat.hand[index];
    if (instance) tryPlayCard(instance.uid);
  },
  endTurn: () => handlers["end-turn"](),
  escape: () => {
    if (state.helpOpen || state.deckViewOpen) handlers["close-overlay"]();
    else if (state.combat && state.combat.selectedUid !== null) {
      state.combat.selectedUid = null;
      render();
    }
  },
  toggleHelp: () => { state.helpOpen = !state.helpOpen; render(); },
  toggleMute: () => handlers.mute(),
  restart: () => restartRun(),
});

window.addEventListener("pointerdown", () => ensureAudio(), { once: true });

const shotMode = params.get("shot");
if (shotMode) applyShotMode(state, shotMode);
render();
