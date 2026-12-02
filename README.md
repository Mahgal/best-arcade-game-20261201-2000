# Ember Drift

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Mahgal/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Mahgal/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete, original arcade game for the browser. Pilot a paper-lantern
skiff through waves of ash creatures: moths that wobble after you,
weavers that zigzag, spitters that lob ember orbs from a distance, and
brutes that split into moths when they burn. Skim past danger to graze
for bonus points, chain kills to raise the combo multiplier, grab cores,
triple-shot and shields, and keep all three lanterns lit as long as
you can.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts`
and visit http://localhost:8080). No network, no build step.

- WASD / arrow keys — move
- Mouse — aim, click or hold Space — fire
- Shift / right-click — dash
- P — pause, M — mute, R — restart after game over

The score sits at the top, lives in the top-left corner, the wave in
the top-right. Game over shows the final score, wave, kills, grazes
and accuracy.

## Build the entry

`node main.ts` copies `game/` and `screenshots/` to the output folder
(`MAKEFUN_OUTPUT_DIR`, default `/output`) and writes `dossier.json`
with the vendored make.fun helper. Two runs write identical bytes.

## Layout

- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded random source
- `game/src/world.js` — the simulation: skiff, shots, creatures, waves
- `game/src/render.js` — canvas drawing and the HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised sound effects
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|title|wave|over`)
- `game/src/main.js` — boot and the fixed-step loop

MIT licensed. All art is drawn with canvas shapes and all sound is
synthesised live; the game loads nothing from the network.
