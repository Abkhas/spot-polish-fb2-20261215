# TWIN LANTERN PORTS

A spot the difference harbor: two near-identical lantern ports side by side, eight differences a harbor, four harbors a run, and a rival on your wake.

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Abkhas/spot-polish-fb2-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Abkhas/spot-polish-fb2-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

## Play

```
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

Click a difference on either picture. H asks for a hint, P pauses. Each harbor gives 150 seconds and takes 5 for a miss; a find pays by how fast you were and how few you had already found.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/index.html`: the page; `game/src/` holds the modules, one job each.
- `game/src/scene.js`: the harbor painter, every element and its variants.
- `game/src/ports.js`: the layout, and the differences a harbor hides.
- `game/src/round.js`, `hint.js`, `rival.js`, `taxonomy.js`: the round's rules, hints, the rival, the kinds of difference.
- `game/src/render.js`: the sheet (header, the two pictures, atlas, rival strip, footer) and every screen.
- `tools/`: screenshot and generator checks, driving headless Chrome.

## License

MIT. See `LICENSE`.
