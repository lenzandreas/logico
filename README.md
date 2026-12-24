# Hang by a Thread

A logic game about hanging pictures badly. Wind a rope around the nails so that
the picture hangs, but falls when the right nails are pulled, and only then. In
some rooms the rope is already laid and you place the nails instead.

21 levels in six rooms. Each room breaks the method that solved the one before.
There are no hints, timers or scores. All levels are open, undo goes back one
pass at a time, and a workbench allows free experiments.

    npm start      # http://localhost:8080
    npm test       # proves the levels, under ten seconds

`site/` is the whole game: no server, build step or dependencies, and it works
offline once opened. Copy it to any static host. For GitHub Pages, set
**Settings > Pages > Source** to **GitHub Actions**; every push to `main` is then
tested and deployed.

| Path | Contents |
|---|---|
| `site/js/rope.js` | The rope: tightening, and the exact test of whether it hangs |
| `site/js/levels.js` | Rooms, levels and goals, as data |
| `site/js/play.js` | One wall: drawing, input, testing |
| `site/js/app.js`, `art.js`, `laid.js`, `dom.js` | Pages, pictures, laid ropes, helpers |
| `tools/words.mjs` | Finds the shortest windings for a goal |
| `tools/laid.mjs` | Searches for laid ropes: `node tools/laid.mjs anyTwo 1 45` |
| `tests/` | Proofs. **`tests/answers.mjs` contains every solution** |

## How it works

A rope is written as the list of nails it passes over, with a sign for the
direction. A pass followed directly by its opposite cancels out. Pulling a nail
deletes it from the list, and the picture falls exactly when everything cancels.
The rope on screen is simulated separately, one point at a time, and may never
sweep across a nail. The tests check that both always agree.

Earlier experiments are in the history: Liar's Grid at `13b1dc8`, and prototypes
of Entangled Rings and The Lockbox at `accb00c`.

Fonts are under the SIL Open Font License, see `site/fonts/LICENSES.txt`.
