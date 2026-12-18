// DOM rendering for Lantern Duel: title, battle table, victory and defeat.
// Pure view code — all rules live in state.js; input wiring lives in main.js.

import { SUITS, headlineValue } from './cards.js';
import { isKindled, canPlay } from './state.js';

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function popupsHtml(state, who) {
  const items = state.popups.filter((p) => p.target === who)
    .map((p) => `<div class="popup ${p.kind}">${esc(p.text)}</div>`).join('');
  return `<div class="popups">${items}</div>`;
}

function duelistPanel(state, who, { name, sub, avatar, avatarClass }) {
  const d = state[who];
  const pct = Math.max(0, Math.round((d.hp / d.maxHp) * 100));
  return `
  <section class="duelist-panel">
    ${popupsHtml(state, who)}
    <div class="who">
      <div class="avatar ${avatarClass}">${avatar}</div>
      <div>
        <div class="who-name">${name}</div>
        <div class="who-sub">${sub}</div>
      </div>
    </div>
    <div class="life-bar">
      <div class="life-fill ${who === 'player' ? 'player' : ''}" style="width:${pct}%"></div>
      <div class="life-text">❤️ ${d.hp} / ${d.maxHp}</div>
    </div>
    <div class="chips">
      <span class="chip shield ${d.shield ? '' : 'dim'}">🛡️ Shield ${d.shield}</span>
      <span class="chip poison ${d.poison ? '' : 'dim'}">🌿 Poison ${d.poison}</span>
    </div>
  </section>`;
}

function cardHtml(state, card, index) {
  const suit = SUITS[card.suit];
  const head = headlineValue(card);
  const kindled = isKindled(state, card);
  const playable = canPlay(state, card);
  return `
  <button class="card ${card.suit} ${kindled ? 'kindled' : ''}" data-play="${card.uid}"
          ${playable ? '' : 'disabled'} aria-label="${esc(card.name)}, cost ${card.cost}. ${esc(card.text)}">
    <span class="card-cost">${card.cost}</span>
    ${kindled ? '<span class="kindled-badge">🔥 KINDLED +2</span>' : `<span class="card-suit">${suit.shape} ${suit.name}</span>`}
    <div class="card-icon">${suit.icon}</div>
    <div class="card-value">${head.value}<small>${head.label}</small></div>
    <div class="card-name">${esc(card.name)}</div>
    <div class="card-text">${esc(card.text)}</div>
    <span class="card-key">${index + 1}</span>
  </button>`;
}

function kindledMeterHtml(state) {
  const pips = Object.entries(SUITS).map(([key, suit]) => {
    const lit = (state.suitsPlayed[key] || 0) >= 1;
    return `<span class="kindled-pip ${lit ? `lit-${key}` : ''}">${suit.shape} ${suit.name}${lit ? ' +2' : ''}</span>`;
  }).join('');
  return `<div class="kindled-meter"><span class="kindled-label">Kindled:</span>${pips}</div>`;
}

function battleHtml(state, muted) {
  const orbs = Array.from({ length: state.maxEnergy }, (_, i) =>
    `<span class="orb ${i < state.energy ? '' : 'spent'}">⚡</span>`).join('');
  const backs = '<div class="card-back">🏮</div>'.repeat(5);
  const flash = state.lastPlayed
    ? `<div class="played-flash">${cardHtml(state, state.lastPlayed, 0).replace('data-play', 'data-flash')}</div>`
    : '';
  return `
  <div class="top-row">
    ${duelistPanel(state, 'warden', { name: 'The Warden', sub: 'Keeper of the last lantern', avatar: '🏮', avatarClass: '' })}
    <div class="enemy-hand" aria-label="The Warden's hand, face down">${backs}</div>
    <section class="intent-box">
      <div class="intent-title">⚠️ Warden's intent</div>
      <div class="intent-text">${state.intent.icon} ${esc(state.intent.label)}</div>
      <div class="intent-hint">It happens when you end your turn — block, heal, or race it.</div>
    </section>
  </div>

  <div class="mid-row">
    <div class="piles">
      <div class="pile"><div class="pile-card deck">${state.deck.length}</div><div class="pile-label">Deck</div></div>
      <div class="pile"><div class="pile-card discard">${state.discard.length}</div><div class="pile-label">Discard</div></div>
    </div>
    <div class="arena">
      <div class="turn-banner">🏮 Turn ${state.turn} · Your move</div>
      <div class="log-line">${esc(state.log)}</div>
      ${kindledMeterHtml(state)}
      ${flash}
    </div>
    <div class="side-tools">
      <button class="mute-btn" data-action="mute">${muted ? '🔇 Sound off' : '🔊 Sound on'}</button>
      <div class="keys-hint">Click a card or press 1–8<br>Space / Enter = End Turn</div>
    </div>
  </div>

  <div class="player-row">
    ${duelistPanel(state, 'player', { name: 'You', sub: 'Lantern challenger', avatar: '🧑', avatarClass: 'player-avatar' })}
    <div class="energy-box">
      <div class="energy-orbs">${orbs}</div>
      <div class="energy-text">${state.energy}/${state.maxEnergy} energy</div>
    </div>
    <button class="end-turn" data-action="end-turn">End Turn ▶<small>Space</small></button>
  </div>

  <div class="hand">${state.hand.map((card, i) => cardHtml(state, card, i)).join('')}</div>`;
}

function titleHtml() {
  const legend = Object.entries(SUITS).map(([key, suit]) => `
    <div class="legend-card ${key}">
      <div class="legend-icon">${suit.icon}</div>
      <div class="legend-name">${suit.shape} ${suit.name}</div>
      <div class="legend-role">${suit.role}</div>
    </div>`).join('');
  return `
  <div class="overlay">
    <h1>🏮 Lantern Duel<br>Ember <span class="amp">&amp;</span> Tide</h1>
    <p class="tagline">A one-on-one card duel against <b>The Warden</b>. Both start at 24 life —
    read its intent every turn, then block it, poison it, or burn it down first.</p>
    <div class="suit-legend">${legend}</div>
    <p class="rules-line"><b>KINDLED:</b> play two cards of the same suit in one turn and the second
    is strengthened (+2). &nbsp;<b>Shield</b> absorbs damage for one turn. &nbsp;<b>Poison</b> bites
    through shield each turn — handy, since the Warden's lantern guard restores 5 shield
    every turn. Energy refills and grows as the duel heats up.</p>
    <button class="big-btn" data-action="start">▶ Start Duel<small>Press Enter</small></button>
  </div>`;
}

function confettiHtml() {
  const colors = ['#f2b63c', '#e8542f', '#2f9be8', '#4cb050', '#ffe9bb'];
  let pieces = '';
  for (let i = 0; i < 42; i++) {
    const left = (i * 37) % 100;
    const top = (i * 53) % 70;
    const delay = ((i * 29) % 34) / 10;
    pieces += `<i style="left:${left}%;top:${top}%;background:${colors[i % colors.length]};animation-delay:-${delay}s;transform:rotate(${(i * 47) % 360}deg)"></i>`;
  }
  return `<div class="confetti">${pieces}</div>`;
}

function endHtml(state) {
  const won = state.screen === 'win';
  return `
  <div class="overlay">
    ${won ? confettiHtml() : ''}
    <h1>${won ? '🏆 VICTORY!' : '🌑 DEFEAT'}</h1>
    <p class="tagline">${won
      ? 'The Warden bows and hands you the last lantern. Ember and tide, mastered.'
      : 'Your lantern gutters out. The Warden keeps its light — this time.'}</p>
    <div class="end-stats">
      <div class="stat-box"><div class="stat-num">${state.player.hp}</div><div class="stat-label">❤️ Your life left</div></div>
      <div class="stat-box"><div class="stat-num">${state.warden.hp}</div><div class="stat-label">🏮 Warden life</div></div>
      <div class="stat-box"><div class="stat-num">${state.turn}</div><div class="stat-label">Turns</div></div>
    </div>
    <button class="big-btn" data-action="start">↻ Play Again<small>Press Enter</small></button>
  </div>`;
}

/** Render the whole app for the given state into the root element. */
export function render(root, state, muted) {
  if (state.screen === 'title') {
    root.innerHTML = titleHtml();
  } else if (state.screen === 'win' || state.screen === 'loss') {
    root.innerHTML = battleHtml(state, muted) + endHtml(state);
  } else {
    root.innerHTML = battleHtml(state, muted);
  }
}
