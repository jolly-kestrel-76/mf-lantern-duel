// Game state and turn flow for Lantern Duel. Pure logic, no DOM:
// the same module drives the browser game and the node self-test.
//
// Rules summary
//   - Both duelists have 24 life. Reduce the Warden to 0 before it does the same to you.
//   - Each turn: energy refills (max grows 3 -> 6), draw up to a 5-card hand.
//   - Shield absorbs damage and expires at the start of its owner's next turn.
//   - Poison ticks at the start of the victim's turn, ignores shield, then fades by 1.
//   - KINDLED: the second (and later) card of the same suit in one turn is
//     strengthened — +2 damage/shield/heal/poison, +1 draw or energy.
//   - The Warden's intent is shown before you act; it resolves on End Turn.

import { buildDeck, shuffle, CARD_BY_ID } from './cards.js';
import { chooseIntent, intentLogLine } from './ai.js';

export const MAX_HP = 24;
export const HAND_SIZE = 5;
export const HAND_CAP = 8;

function duelist() {
  return { hp: MAX_HP, maxHp: MAX_HP, shield: 0, poison: 0 };
}

export function newGame(rng = Math.random) {
  const state = {
    screen: 'battle', // 'title' | 'battle' | 'win' | 'loss'
    turn: 1,
    player: duelist(),
    warden: duelist(),
    energy: 3,
    maxEnergy: 3,
    deck: buildDeck(rng),
    hand: [],
    discard: [],
    suitsPlayed: {}, // suit -> count this turn (drives Kindled)
    intent: null,
    log: 'The Warden lights its lantern. Your move.',
    popups: [], // {target:'player'|'warden', text, kind} for the renderer
    lastPlayed: null, // card instance most recently played (centre flash)
    rng,
  };
  drawCards(state, HAND_SIZE);
  state.intent = chooseIntent(state, rng);
  return state;
}

export function maxEnergyForTurn(turn) {
  return Math.min(6, 3 + Math.floor((turn - 1) / 3));
}

export function drawCards(state, count) {
  for (let i = 0; i < count && state.hand.length < HAND_CAP; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard.splice(0), state.rng);
    }
    state.hand.push(state.deck.pop());
  }
}

/** Is this card Kindled right now (its suit already played this turn)? */
export function isKindled(state, card) {
  return (state.suitsPlayed[card.suit] || 0) >= 1;
}

export function canPlay(state, card) {
  return state.screen === 'battle' && card.cost <= state.energy;
}

/** Apply damage to a duelist through shield. Returns HP actually lost. */
export function dealDamage(state, who, amount, { ignoreShield = false } = {}) {
  const target = state[who];
  let remaining = amount;
  if (!ignoreShield && target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
    if (absorbed > 0) state.popups.push({ target: who, text: `🛡️-${absorbed}`, kind: 'shield' });
  }
  if (remaining > 0) {
    target.hp = Math.max(0, target.hp - remaining);
    state.popups.push({ target: who, text: `-${remaining}`, kind: 'damage' });
  }
  return remaining;
}

function heal(state, who, amount) {
  const target = state[who];
  const healed = Math.min(target.maxHp - target.hp, amount);
  if (healed > 0) {
    target.hp += healed;
    state.popups.push({ target: who, text: `+${healed}`, kind: 'heal' });
  }
  return healed;
}

function checkEnd(state) {
  if (state.warden.hp <= 0) { state.screen = 'win'; return true; }
  if (state.player.hp <= 0) { state.screen = 'loss'; return true; }
  return false;
}

/**
 * Play a card from hand by uid. Returns a small report
 * { ok, kindled, effects } — effects names the sounds to play.
 */
export function playCard(state, uid) {
  const index = state.hand.findIndex((c) => c.uid === uid);
  if (index === -1) return { ok: false };
  const card = state.hand[index];
  if (!canPlay(state, card)) return { ok: false, reason: 'energy' };

  const kindled = isKindled(state, card);
  state.energy -= card.cost;
  state.hand.splice(index, 1);
  state.discard.push(card);
  state.suitsPlayed[card.suit] = (state.suitsPlayed[card.suit] || 0) + 1;
  state.lastPlayed = card;

  // Kindled bonus: +2 to the card's numbers, +1 draw/energy.
  const dmg = (card.dmg || 0) + (kindled && card.dmg ? 2 : 0);
  const shield = (card.shield || 0) + (kindled && card.shield ? 2 : 0);
  const healAmt = (card.heal || 0) + (kindled && card.heal ? 2 : 0);
  const poison = (card.poison || 0) + (kindled && card.poison ? 2 : 0);
  const draw = (card.draw || 0) + (kindled && card.draw ? 1 : 0);
  const energy = (card.energy || 0) + (kindled && card.energy && !card.draw ? 1 : 0);

  const effects = [];
  if (dmg) { dealDamage(state, 'warden', dmg); effects.push('attack'); }
  if (poison) {
    state.warden.poison += poison;
    state.popups.push({ target: 'warden', text: `🌿+${poison}`, kind: 'poison' });
    effects.push('poison');
  }
  if (shield) {
    state.player.shield += shield;
    state.popups.push({ target: 'player', text: `🛡️+${shield}`, kind: 'shield' });
    effects.push('shield');
  }
  if (healAmt) { heal(state, 'player', healAmt); effects.push('heal'); }
  if (energy) { state.energy += energy; effects.push('star'); }
  if (draw) { drawCards(state, draw); effects.push('draw'); }
  if (card.selfDmg) dealDamage(state, 'player', card.selfDmg, { ignoreShield: true });

  state.log = `${card.name}${kindled ? ' — KINDLED!' : ''} ${describeEffects({ dmg, shield, healAmt, poison, draw, energy })}`.trim();
  checkEnd(state);
  return { ok: true, kindled, effects, card };
}

function describeEffects({ dmg, shield, healAmt, poison, draw, energy }) {
  const parts = [];
  if (dmg) parts.push(`${dmg} damage`);
  if (poison) parts.push(`${poison} poison`);
  if (shield) parts.push(`+${shield} shield`);
  if (healAmt) parts.push(`heal ${healAmt}`);
  if (draw) parts.push(`draw ${draw}`);
  if (energy) parts.push(`+${energy} energy`);
  return parts.length ? `(${parts.join(', ')})` : '';
}

/** Poison tick at the start of a duelist's turn. Returns damage dealt. */
export function poisonTick(state, who) {
  const target = state[who];
  if (target.poison <= 0) return 0;
  const dmg = target.poison;
  target.poison = Math.max(0, target.poison - 1);
  dealDamage(state, who, dmg, { ignoreShield: true });
  state.popups.push({ target: who, text: '🌿 poison', kind: 'poison' });
  return dmg;
}

/**
 * End the player's turn: discard the hand, the Warden acts on its intent,
 * then a fresh player turn begins. Returns { effects } for sound cues.
 */
export function endTurn(state) {
  if (state.screen !== 'battle') return { ok: false, effects: [] };
  const effects = [];
  state.discard.push(...state.hand.splice(0));
  state.lastPlayed = null;

  // --- Warden turn: its old shield expires, poison ticks, intent resolves.
  // The lantern guard then restores 5 shield, so pure racing is slow and
  // poison (which ignores shield) is the efficient way through.
  state.warden.shield = 5;
  if (poisonTick(state, 'warden') > 0) effects.push('poison');
  if (checkEnd(state)) { state.log = 'The poison finishes the Warden!'; return { ok: true, effects }; }

  const intent = state.intent;
  state.log = intentLogLine(intent);
  switch (intent.kind) {
    case 'strike':
    case 'heavy':
      dealDamage(state, 'player', intent.amount);
      effects.push('hurt');
      break;
    case 'shield':
      state.warden.shield += intent.amount;
      state.popups.push({ target: 'warden', text: `🛡️+${intent.amount}`, kind: 'shield' });
      effects.push('shield');
      break;
    case 'poison':
      state.player.poison += intent.amount;
      state.popups.push({ target: 'player', text: `🌿+${intent.amount}`, kind: 'poison' });
      effects.push('poison');
      break;
    case 'mend':
      heal(state, 'warden', intent.amount);
      effects.push('heal');
      break;
  }
  if (checkEnd(state)) return { ok: true, effects };

  // --- New player turn: shield expires, poison ticks, energy refills, draw.
  state.turn += 1;
  state.player.shield = 0;
  state.suitsPlayed = {};
  if (poisonTick(state, 'player') > 0) {
    effects.push('poison');
    state.log += ' Poison bites you.';
  }
  if (checkEnd(state)) return { ok: true, effects };
  state.maxEnergy = maxEnergyForTurn(state.turn);
  state.energy = state.maxEnergy;
  drawCards(state, HAND_SIZE);
  state.intent = chooseIntent(state, state.rng);
  effects.push('draw');
  return { ok: true, effects };
}

/**
 * Deterministic mid-duel state for screenshots (?shot=battle|win|loss):
 * both duelists hurt, shield and poison up, Kindled live, four suits in hand.
 */
export function shotState(kind, rng) {
  const state = newGame(rng);
  const byId = (id) => ({ uid: 9000 + Math.floor(rng() * 1e6) + id.length, ...CARD_BY_ID[id] });
  state.turn = 6;
  state.maxEnergy = 5;
  state.energy = 3;
  state.player = { hp: 17, maxHp: MAX_HP, shield: 6, poison: 2 };
  state.warden = { hp: 13, maxHp: MAX_HP, shield: 4, poison: 3 };
  state.hand = ['inferno', 'veil', 'briar', 'insight', 'lance'].map(byId);
  state.suitsPlayed = { ember: 1 }; // Ember Lance in hand is Kindled
  state.deck = state.deck.slice(0, 12);
  state.discard = Array.from({ length: 9 }, () => byId('spark'));
  state.intent = { kind: 'strike', amount: 7, icon: '⚔️', label: 'Warden will strike for 7' };
  state.log = 'Ember Spark — KINDLED next Ember card hits +2. Block the 7, or race?';
  state.popups = [];
  if (kind === 'win') {
    state.screen = 'win';
    state.turn = 8;
    state.player = { hp: 9, maxHp: MAX_HP, shield: 4, poison: 0 };
    state.warden = { hp: 0, maxHp: MAX_HP, shield: 0, poison: 2 };
  } else if (kind === 'loss') {
    state.screen = 'loss';
    state.turn = 11;
    state.player = { hp: 0, maxHp: MAX_HP, shield: 0, poison: 3 };
    state.warden = { hp: 6, maxHp: MAX_HP, shield: 5, poison: 1 };
  }
  return state;
}
