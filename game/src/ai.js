// The Warden: an opponent whose next move is always shown (its "intent"),
// so every player turn is a readable decision — block it, race it, or heal.

/**
 * Decide the Warden's intent for the coming enemy turn.
 * Returns { kind, amount, label, icon } where kind is
 * 'strike' | 'shield' | 'poison' | 'mend' | 'heavy'.
 */
export function chooseIntent(state, rng) {
  const turn = state.turn;
  const warden = state.warden;
  const scale = Math.floor(turn / 4); // the duel heats up over time
  const roll = rng();

  // Hurt Wardens defend and mend — a window for the player to push damage.
  if (warden.hp <= 11 && roll < 0.5) {
    const heal = 6 + scale;
    return { kind: 'mend', amount: heal, icon: '💧', label: `Warden will mend ${heal} HP` };
  }
  if (warden.hp <= 14 && roll < 0.3) {
    const shield = 10 + scale;
    return { kind: 'shield', amount: shield, icon: '🛡️', label: `Warden will raise ${shield} shield` };
  }
  // Every few turns a telegraphed heavy blow: block or pay for it.
  if (turn % 4 === 0 && roll < 0.75) {
    const dmg = 12 + scale;
    return { kind: 'heavy', amount: dmg, icon: '🔥', label: `Warden winds up a HEAVY strike for ${dmg}!` };
  }
  if (roll < 0.22) {
    const poison = 3 + (turn >= 7 ? 1 : 0);
    return { kind: 'poison', amount: poison, icon: '🌿', label: `Warden will poison you (${poison})` };
  }
  if (roll < 0.38) {
    const shield = 9 + scale;
    return { kind: 'shield', amount: shield, icon: '🛡️', label: `Warden will raise ${shield} shield` };
  }
  const dmg = 8 + scale + Math.floor(rng() * 3);
  return { kind: 'strike', amount: dmg, icon: '⚔️', label: `Warden will strike for ${dmg}` };
}

/** Short verb used in the combat log when the intent resolves. */
export function intentLogLine(intent) {
  switch (intent.kind) {
    case 'strike': return `The Warden strikes for ${intent.amount}!`;
    case 'heavy':  return `The Warden's heavy blow lands for ${intent.amount}!`;
    case 'shield': return `The Warden raises ${intent.amount} shield.`;
    case 'poison': return `The Warden poisons you (${intent.amount}).`;
    case 'mend':   return `The Warden mends ${intent.amount} HP.`;
    default:       return 'The Warden waits.';
  }
}
