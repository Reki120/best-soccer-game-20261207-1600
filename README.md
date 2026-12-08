# Floodlight Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Reki120/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Reki120/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Seven-a-side soccer under the floodlights: **Ember** (red) v **Tide** (blue) on a
striped pitch with a bobbing crowd, ad boards, and a match clock that runs to
full time. A complete static browser game — open `game/index.html`, no network,
no build step.

## Controls

- **Move** — WASD / arrow keys · **Sprint** — Shift (drains stamina)
- **Pass** — J or right-click (aim with the mouse) · **Through ball** — L
- **Shoot** — hold K or left-click to charge, release to strike at the mouse
- **Tackle** — J when defending · **Switch player** — Space
- **Pause** — P · **Restart** — R · **Difficulty** — 1 Amateur, 2 Pro, 3 Legend

## Features

- Two full 7-a-side teams with numbered kits, shadows, and run animation
- AI that holds a shifting shape, presses in pairs, dribbles, passes to the
  open man, shoots with lift, and goalkeepers who track, dive, and distribute
- Ball physics: travelling passes, rising charged shots, post rebounds,
  interceptions, tackles, stamina management
- Scoreboard with half indicator and a 90-minute clock over a 150-second match,
  kickoff and goal celebrations with confetti and a crowd that swells,
  second half, full-time screen with shots and possession
- Synthesized WebAudio sound: kicks, tackles, posts, whistle, crowd — no files

Source is split by job under `game/src/`: `config.js` (tuning), `pitch.js`
(stadium), `players.js` (entities), `ai.js` (team brain), `hud.js` (screens),
`audio.js` (synth), `main.js` (match engine). `main.ts` hands the game in:
it copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the kit's `vendor/makefun-game.ts`.
