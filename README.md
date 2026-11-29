# Tumbleyard — Physics Sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/pusaka99/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/pusaka99/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox that plays offline in a desktop browser from static files — no
network request, no library. Build with the toolbar, then knock it all down.

**Play it:** serve `game/` with any static server and open `game/index.html`
(`python3 -m http.server` from this directory, then http://localhost:8000/game/).

**How it works:** verlet particles with distance constraints — balls, crates, planks and
chains — over a yard with a floor, walls, a ramp and a high platform. Grab any part with
the mouse and throw it. Topple the tower's crates off their platform to score.

**Tools (toolbar, keys 1–8):** Grab, Ball, Bouncy, Heavy, Box, Plank, Chain, Erase.
**Presets:** `T` tower, `B` bridge, `W` wrecker, `R` ball rain, `P` pyramid.
**Keys:** `Space` pause, `G` cycle gravity (normal/low/zero), `←`/`→` wind, `C` clear.

**Screenshots:** real renders of the game's own code (`?shot=cover|build|play|flight`).

Entry for the [make.fun physics sandbox bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) — an original game, built for the competition.
