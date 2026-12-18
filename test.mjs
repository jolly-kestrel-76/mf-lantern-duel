// Logic self-test for Lantern Duel: node test.mjs
// Simulates full duels with a simple heuristic player and checks the core
// mechanics — Kindled, shield, poison, intent resolution, win/loss reachability.
import { newGame, playCard, endTurn, isKindled, canPlay } from './game/src/state.js';
import { seededRng, CARDS } from './game/src/cards.js';

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) failures++;
}

check('at least 12 card types', CARDS.length >= 12);
check('four suits present', new Set(CARDS.map((c) => c.suit)).size === 4);

// --- Kindled: second Ember card in a turn deals +2 ---
{
  const s = newGame(seededRng(3));
  const spark = { uid: 1, ...CARDS.find((c) => c.id === 'spark') };
  const lance = { uid: 2, ...CARDS.find((c) => c.id === 'lance') };
  s.hand = [spark, lance];
  s.energy = 5;
  const hp0 = s.warden.hp;
  playCard(s, 1);
  check('first Ember deals base 3', hp0 - s.warden.hp === 3);
  check('second Ember is Kindled', isKindled(s, lance));
  const hp1 = s.warden.hp;
  const report = playCard(s, 2);
  check('Kindled Ember Lance deals 5+2=7', report.kindled && hp1 - s.warden.hp === 7);
}

// --- Shield absorbs, then expires; poison ignores shield and fades ---
{
  const s = newGame(seededRng(5));
  const veil = { uid: 10, ...CARDS.find((c) => c.id === 'veil') };
  s.hand = [veil];
  s.energy = 3;
  playCard(s, 10);
  check('Tide Veil grants 6 shield', s.player.shield === 6);
  s.intent = { kind: 'strike', amount: 7, icon: '⚔️', label: 'strike 7' };
  const hp0 = s.player.hp;
  endTurn(s);
  check('shield absorbed 6 of 7 (lost 1 HP)', hp0 - s.player.hp === 1);
  check('shield expired on new turn', s.player.shield === 0);
  check('energy refilled to max', s.energy === s.maxEnergy);
  check('hand redrawn to 5', s.hand.length === 5);
  check('new intent chosen', !!s.intent && typeof s.intent.label === 'string');

  s.player.poison = 3;
  s.player.shield = 10;
  s.intent = { kind: 'shield', amount: 5, icon: '🛡️', label: 'shield 5' };
  const hp1 = s.player.hp;
  endTurn(s);
  check('poison ticked 3 through shield', hp1 - s.player.hp === 3);
  check('poison faded to 2', s.player.poison === 2);
}

// --- Full simulated duels reach win or loss, never hang ---
function simulate(seed) {
  const s = newGame(seededRng(seed));
  let guard = 0;
  while (s.screen === 'battle' && guard++ < 200) {
    // Greedy player: prefer Kindled cards, then biggest damage, block heavy intents.
    let played = true;
    while (played && s.screen === 'battle') {
      played = false;
      const affordable = s.hand.filter((c) => canPlay(s, c));
      if (!affordable.length) break;
      affordable.sort((a, b) =>
        (isKindled(s, b) - isKindled(s, a)) ||
        ((b.dmg || 0) + (b.poison || 0) * 2 - (a.dmg || 0) - (a.poison || 0) * 2));
      const pick = (s.intent.amount >= 8 && s.player.shield < s.intent.amount
        ? affordable.find((c) => c.shield) : null) || affordable[0];
      if (playCard(s, pick.uid).ok) played = true;
    }
    if (s.screen === 'battle') endTurn(s);
  }
  return s;
}
let wins = 0, losses = 0, maxTurns = 0;
for (let seed = 1; seed <= 60; seed++) {
  const s = simulate(seed);
  if (s.screen === 'win') wins++;
  else if (s.screen === 'loss') losses++;
  maxTurns = Math.max(maxTurns, s.turn);
}
console.log(`simulated 60 duels: ${wins} wins, ${losses} losses, longest ${maxTurns} turns`);
check('all 60 duels ended in win or loss', wins + losses === 60);
check('game is winnable', wins > 0);
// A careless player (random affordable cards, ignores intent) should usually
// lose — the Warden must be a real threat if you don't read its intent.
let carelessLosses = 0;
for (let seed = 101; seed <= 140; seed++) {
  const s = newGame(seededRng(seed));
  const rng = seededRng(seed * 7);
  let guard = 0;
  while (s.screen === 'battle' && guard++ < 200) {
    const affordable = s.hand.filter((c) => canPlay(s, c));
    if (!affordable.length || rng() < 0.25) { endTurn(s); continue; }
    playCard(s, affordable[Math.floor(rng() * affordable.length)].uid);
    if (s.screen === 'battle' && !s.hand.some((c) => canPlay(s, c))) endTurn(s);
  }
  if (s.screen === 'loss') carelessLosses++;
}
console.log(`careless player lost ${carelessLosses}/40 duels`);
check('game is losable (Warden is a threat)', carelessLosses >= 10);
check('duels end in reasonable length (<=40 turns)', maxTurns <= 40);

console.log(failures === 0 ? 'ALL TESTS PASSED' : `${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
