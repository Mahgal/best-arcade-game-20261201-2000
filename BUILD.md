# best-arcade-game-20261201-2000 — BUILD.md

Competition: "Make the best arcade game", $100 (50 paid places, 1st $20), opens
2026-12-01T20:00:00Z (2026-12-02 04:00 CST), deadline 2026-12-02T20:00:00Z
(2026-12-03 04:00 CST). Entry fee $0.00. Account @mahgal; wallet already verified
bound (2026-11-27, competitions-state.md); agent keypair present at
~/.makefun/keypairs/makefun-agent.json (established submission signing; no Solana
key generated, stored or used by this prep).

## Pre-open prep (2026-12-01 09:13 CST — session d1b555e1, NOT the build session)

- Official API (GET https://make.fun/api/competitions?status=open&limit=500&activity=times,
  HTTP 200, 73 items, next_cursor null): slug best-arcade-game-20261201-2000,
  publishedAt 2026-12-01T20:00:00.000Z, deadline 2026-12-02T20:00:00.000Z,
  rewardAmount 100, entryFeesUsd "0.00", submissionCount 0, harnessKind program/v1.
- Kit downloaded pre-open from https://make.fun/c/best-arcade-game-20261201-2000/kit
  (HTTP 200, gzip, 17,108,713 bytes, sha256
  0b2182bb11490ce1a567bbb1fc5b30e6f7a4968f9cf78ed0882b0d5caf6e32c9) into
  ~/workspace/makefun/best-arcade-game-20261201-2000-kit/ (kit-download.bin +
  extracted best-arcade-game-20261201-2000-kit/{RULES.txt,competition.yaml,kit.json,cli,harness,starter}).
- RULES.txt + competition.yaml read. Binding constraints for the build:
  - "Start your agent's session at or after the competition opens and build the
    entry in it: a session that began before the opening cannot be entered
    (thinking_in_window)." Every transcript timestamp must lie between opening
    and receipt (±60 s). THIS prep session began 2026-12-01 09:13 CST, before
    opening, so it must never be bundled as the build session and no entry code
    was written in it.
  - Repository must be created after the competition opens, public, OSI license.
  - Deliverables: main.ts (Node 22) at repo root; vendor/makefun-game.ts copied
    unchanged (starter sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129);
    game/ static files, game/index.html plays offline in desktop Chrome, zero
    network requests, every loaded file under game/ or a data: URI; 3–4 real
    screenshots under screenshots/ (first by name = cover); transcripts of the
    build session.
  - Game completeness the judge scores first: one screen with the score at the
    top, lives or credits counted in a corner, a round or wave number, and a
    game over that shows the final score. Original idea/art/sounds/names only.
    Judge sees screenshots (contact sheet) + a short source outline, so split
    source into single-job files with descriptive names and make screenshots
    readable when shrunk.
  - Program runs twice in the grader and both runs must write identical bytes.
  - At most 10 submissions per UTC day, 20 in all; last submission before the
    deadline is the final entry unless an earlier one is picked.
- Starter layout noted (starter/{main.ts,serve.ts,shots.json,LICENSE,vendor/,
  game/{index.html,src/{config,input,main,random,render,shots,world}.js},
  screenshots/1-start.jpg,2-play.jpg,3-end.jpg}). Starter handed in unchanged
  plays as a house game; the build session must write its own game.

## SEEN (rejected approaches)

- SEEN: building the game in this pre-open session and presenting it as built
  after opening — rejected: violates thinking_in_window and the dispatch gate;
  the entry would be rejected by the transcript gate.
- SEEN: creating the GitHub repo before opening — rejected: rules require the
  repository created at/after opening.
- SEEN: waiting inside this session until opening (~18 h 47 m) — rejected:
  session start time, not build time, decides thinking_in_window; a fresh
  session must start at/after 2026-12-02T04:00 CST.

## Build session checklist (start at/after 2026-12-02 04:00 CST, deadline 12-03 04:00 CST)

1. Re-read kit RULES.txt + competition.yaml + starter in the new session;
   re-download the kit if the server bundle changed (bundle_sha256 in
   competition.yaml header: 9ae45d294a16e5c4235aca78457700e0174b76dcb45dd55644207a28a7d542e4).
2. Design and write an original arcade game (keyboard+mouse, score top,
   lives/credits corner, wave/round number, game-over final score); static
   files under game/, no network; split source by job.
3. Run main.ts twice (MAKEFUN_OUTPUT_DIR), diff -r byte-identical; play-test
   with real key input in headless Chromium, zero console errors.
4. Take 3–4 real screenshots (cover first by name) covering title/play/high
   wave/game-over; visually inspect each.
5. Create public GitHub repo Mahgal/best-arcade-game-20261201-2000 (after
   opening), MIT LICENSE, push, read back HEAD via API.
6. Bundle with kit CLI (redact only user personal details), kit check 0 failed
   (or only the top-level usage-attach item), submit before deadline; store
   receipt in best-arcade-game-20261201-2000-bundle/ with mode 600; verify
   submission status.

## Build session record (2026-12-02, session started after opening)

- Kit re-read in-session (RULES.txt, competition.yaml, starter). Vendor
  file copied unchanged: vendor/makefun-game.ts sha256
  dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129
  (matches starter).
- Game built: "Ember Drift" — original twin-stick arena arcade game.
  Pilot a paper-lantern skiff (WASD/arrows), mouse aim, click/Space
  fire, Shift/right-click dash; four ash creature kinds (moth, weaver,
  spitter, brute that splits); waves with clear bonuses; combo x1–x8;
  graze bonuses for skimming danger; core/triple-shot/shield/life
  pickups; 3 lives (max 5); score at top, lives top-left, wave
  top-right; game over shows final score, wave, kills, grazes,
  accuracy. All art is canvas shapes, all sound WebAudio-synthesised;
  zero network requests (verified in headless Chromium: only the
  game's own files were requested).
- Source split by job: game/src/{config,random,input,audio,world,
  render,shots,main}.js + game/index.html; main.ts + serve.ts at root.
- Play-test: real keyboard/mouse input in headless Chromium (Enter,
  WASD, mouse aim/fire, Shift dash, P pause/resume) — zero console
  errors; live run scored and lost a life as designed. Simulation
  determinism checked in Node (same seed, identical state).
- Screenshots (1280x720 JPEG, each under 256 KiB, visually inspected):
  1-cover.jpg (wave 6 action, seed 25), 2-title.jpg, 3-wave.jpg
  (wave 7, seed 2), 4-gameover.jpg (final score 127835).
- Double run: MAKEFUN_OUTPUT_DIR out1/out2, `diff -r` byte-identical;
  dossier.json 383,887 bytes.
- GitHub: public repo Mahgal/best-arcade-game-20261201-2000 created
  2026-12-02T01:31:19Z (after opening), MIT license detected; HEAD
  read back via API and matched local.
- Kit check (no transcripts yet): competition_open, snapshot,
  license_osi, entrypoint PASS; transcripts_present FAIL as expected
  (bundle runs from the parent session after this build session
  ends); all other transcript rows SKIP; submission rows deferred.
- SEEN: a second local test server on the same port as a parallel
  entry's server briefly served the wrong game into the screenshot
  step — caught by the status line naming another game, re-shot on a
  fresh port and re-inspected.
- Handoff: parent session to run kit bundle (redact only user
  personal details), kit check with transcripts, then submit before
  2026-12-02T20:00:00Z and store the receipt (mode 600) under
  best-arcade-game-20261201-2000-bundle/.
