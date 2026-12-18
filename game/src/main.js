// Lantern Duel entry point: input, screen flow and screenshot modes.
//   ?shot=title | battle | win | loss  — deterministic states for screenshots
//   ?seed=N                            — reproducible shuffle / Warden intents

import { newGame, playCard, endTurn, shotState } from './state.js';
import { seededRng } from './cards.js';
import { render } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const rng = params.has('seed') || shot ? seededRng(seed) : Math.random;

let state;
if (shot === 'title') {
  state = newGame(rng);
  state.screen = 'title';
} else if (shot === 'battle' || shot === 'win' || shot === 'loss') {
  state = shotState(shot, rng);
} else {
  state = newGame(rng);
  state.screen = 'title';
}
if (shot) document.body.classList.add('shot');

let popupTimer = null;
function draw() {
  render(root, state, isMuted());
  if (state.popups.length) {
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => { state.popups = []; draw(); }, 1200);
  }
}

function playEffects(effects) {
  for (const name of effects) if (sfx[name]) sfx[name]();
}

function startDuel() {
  sfx.click();
  state = newGame(params.has('seed') ? seededRng(seed) : Math.random);
  draw();
}

function tryPlay(uid) {
  const report = playCard(state, uid);
  if (!report.ok) { sfx.click(); return; }
  playEffects(report.effects.length ? report.effects : ['click']);
  draw();
  if (state.screen === 'win') sfx.victory();
  if (state.screen === 'loss') sfx.defeat();
}

function tryEndTurn() {
  if (state.screen !== 'battle') return;
  const report = endTurn(state);
  playEffects(report.effects);
  draw();
  if (state.screen === 'win') sfx.victory();
  if (state.screen === 'loss') sfx.defeat();
}

root.addEventListener('click', (event) => {
  const cardBtn = event.target.closest('[data-play]');
  if (cardBtn && !cardBtn.disabled) { tryPlay(Number(cardBtn.dataset.play)); return; }
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;
  const action = actionBtn.dataset.action;
  if (action === 'start') startDuel();
  else if (action === 'end-turn') tryEndTurn();
  else if (action === 'mute') { setMuted(!isMuted()); sfx.click(); draw(); }
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (state.screen === 'title' || state.screen === 'win' || state.screen === 'loss') {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); startDuel(); }
    return;
  }
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    tryEndTurn();
    return;
  }
  const n = Number(event.key);
  if (Number.isInteger(n) && n >= 1 && n <= state.hand.length) {
    tryPlay(state.hand[n - 1].uid);
  }
});

draw();
