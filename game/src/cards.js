// Card catalogue and deck building for Lantern Duel.
// Four suits, each readable by colour, shape and icon — never by emoji alone:
//   ember (red triangle, fire)  = direct damage
//   tide  (blue droplet, wave)  = shield and healing
//   thorn (green diamond, leaf) = poison over time
//   star  (gold star)           = draw and energy

export const SUITS = {
  ember: { name: 'Ember', icon: '🔥', shape: '▲', role: 'Attack' },
  tide:  { name: 'Tide',  icon: '💧', shape: '●', role: 'Shield · Heal' },
  thorn: { name: 'Thorn', icon: '🌿', shape: '◆', role: 'Poison' },
  star:  { name: 'Star',  icon: '⭐', shape: '★', role: 'Draw · Energy' },
};

// dmg / shield / heal / poison / draw / energy / selfDmg — absent means zero.
export const CARDS = [
  { id: 'cinder',   name: 'Cinder Flick',  suit: 'ember', cost: 0, dmg: 2,                 text: 'Deal 2 damage.' },
  { id: 'spark',    name: 'Ember Spark',   suit: 'ember', cost: 1, dmg: 3,                 text: 'Deal 3 damage.' },
  { id: 'lance',    name: 'Ember Lance',   suit: 'ember', cost: 2, dmg: 5,                 text: 'Deal 5 damage.' },
  { id: 'inferno',  name: 'Inferno Bloom', suit: 'ember', cost: 3, dmg: 8, selfDmg: 2,    text: 'Deal 8 damage. Take 2 damage.' },
  { id: 'veil',     name: 'Tide Veil',     suit: 'tide',  cost: 1, shield: 6,              text: 'Gain 6 shield.' },
  { id: 'mend',     name: 'Tide Mend',     suit: 'tide',  cost: 2, heal: 5, shield: 2,    text: 'Heal 5. Gain 2 shield.' },
  { id: 'moonlit',  name: 'Moonlit Tide',  suit: 'tide',  cost: 3, shield: 11, heal: 2,   text: 'Gain 11 shield. Heal 2.' },
  { id: 'hex',      name: 'Thorn Hex',     suit: 'thorn', cost: 1, poison: 2,              text: 'Apply 2 poison.' },
  { id: 'briar',    name: 'Thorn Briar',   suit: 'thorn', cost: 2, poison: 3, shield: 3,  text: 'Apply 3 poison. Gain 3 shield.' },
  { id: 'snare',    name: 'Bramble Snare', suit: 'thorn', cost: 2, dmg: 2, poison: 2,     text: 'Deal 2 damage. Apply 2 poison.' },
  { id: 'insight',  name: 'Star Insight',  suit: 'star',  cost: 1, draw: 2,                text: 'Draw 2 cards.' },
  { id: 'surge',    name: 'Star Surge',    suit: 'star',  cost: 0, energy: 2,              text: 'Gain 2 energy.' },
  { id: 'starfall', name: 'Starfall Wish', suit: 'star',  cost: 2, draw: 1, heal: 3, energy: 1, text: 'Draw 1. Heal 3. Gain 1 energy.' },
  { id: 'twin',     name: 'Twin Lantern',  suit: 'star',  cost: 2, dmg: 4, shield: 4,     text: 'Deal 4 damage. Gain 4 shield.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// Copies of each card in the player's 27-card deck.
const DECK_RECIPE = {
  cinder: 2, spark: 3, lance: 2, inferno: 1,
  veil: 3, mend: 2, moonlit: 1,
  hex: 2, briar: 2, snare: 2,
  insight: 2, surge: 2, starfall: 1, twin: 2,
};

/** The big number printed on a card face: its headline value. */
export function headlineValue(card) {
  if (card.dmg) return { value: card.dmg, label: 'DMG' };
  if (card.poison) return { value: card.poison, label: 'POISON' };
  if (card.heal) return { value: card.heal, label: 'HEAL' };
  if (card.shield) return { value: card.shield, label: 'SHIELD' };
  if (card.draw) return { value: card.draw, label: 'DRAW' };
  if (card.energy) return { value: card.energy, label: 'ENERGY' };
  return { value: 0, label: '' };
}

let uidCounter = 0;

/** A fresh shuffled deck of card instances ({uid, ...definition}). */
export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of Object.entries(DECK_RECIPE)) {
    for (let i = 0; i < copies; i++) deck.push({ uid: ++uidCounter, ...CARD_BY_ID[id] });
  }
  shuffle(deck, rng);
  return deck;
}

export function shuffle(array, rng) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/** Deterministic RNG (mulberry32) so screenshot states and tests are stable. */
export function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
