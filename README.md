# mf-lantern-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jolly-kestrel-76/mf-lantern-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jolly-kestrel-76/mf-lantern-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Lantern Duel — Ember & Tide** is an original one-on-one card battler. You face
**The Warden**, keeper of the last lantern. Both duelists start at 24 life with a
27-card deck across four suits, each readable by colour, shape and icon:

- 🔥 **Ember** (red ▲) — direct damage, up to Inferno Bloom's 8
- 💧 **Tide** (blue ●) — shield and healing
- 🌿 **Thorn** (green ◆) — poison that bites through shield every turn
- ⭐ **Star** (gold ★) — draw cards and gain energy

The twist is information: the Warden's next move is always shown as an **intent**
("Warden will strike for 7", "Warden winds up a HEAVY strike for 10!"), so every
turn is a real decision — block it, heal through it, poison it, or race it.
And the combo rule: **Kindled** — play two cards of the same suit in one turn and
the second is strengthened (+2 damage/shield/heal/poison, +1 draw/energy), which
rewards planning your hand as pairs instead of playing cards one by one.

Energy refills each turn and grows from 3 to 6 as the duel heats up; the Warden
hits harder, mends when hurt, and telegraphs a heavy blow every few turns.
Shield absorbs damage for one turn; poison ticks at the start of the victim's
turn and fades by 1 — the efficient way through the Warden's lantern guard,
which restores 5 shield every turn. Reduce the Warden to 0 life before it does
the same to you. (Balance check in `test.mjs`: a player who reads intents and
Kindles wins; a careless random player loses 33 of 40 simulated duels.)

## How to play

- Click a card (or press **1–8**) to play it; cards you can't afford are dimmed.
- A glowing **KINDLED +2** badge means that card's suit was already played this turn.
- **End Turn** button, **Space** or **Enter** ends your turn and the Warden acts on its intent.
- **Enter** starts the duel from the title screen and restarts after victory/defeat.
- 🔊 button toggles the WebAudio sound effects (no audio files, all synthesized).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Plain static files under `game/` — no build step, no libraries, no network
requests, works offline. Screenshot states: `?shot=title`, `?shot=battle`,
`?shot=win`, `?shot=loss` (add `&seed=N` for a reproducible shuffle).
Logic self-test: `node test.mjs`.

Entered on make.fun: https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000
