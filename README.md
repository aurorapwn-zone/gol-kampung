# Gol Kampung

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aurorapwn-zone/gol-kampung/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aurorapwn-zone/gol-kampung/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Gol Kampung is a 5v5 street soccer game at dusk: Elang (red) vs Komodo (blue) on a village pitch, two minutes on the clock, most goals wins. Dribble, pass, sprint on a stamina bar, shoot for the corners — the keeper reads your shot and dives, so place it wide. Teammates hold their shape and offer for passes, opponents press, and the crowd jumps and throws confetti when the ball crosses the line.

## Controls

- WASD / arrow keys — move
- Space — pass to the best open team-mate
- Enter — shoot (aims for a corner)
- Shift — sprint (drains stamina; tired players slow down)
- Q — switch to another player

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Or run the entry program, which copies the game and its screenshots to out/ and writes out/dossier.json:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=5w7755dq&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
