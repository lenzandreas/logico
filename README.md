# Liar's Grid

Hard logic puzzles for the browser. Each puzzle is an empty number grid and a
list of rules, and one or two of the rules are false. Fill the grid and find the
lie. Every lie you expose returns in the chapter's last puzzle, where all of them
are true except one.

No server, no accounts, no build step and no dependencies. Progress is kept in
the player's browser, and the game works offline once it has been opened.

## Run and test

    npm start      # http://localhost:8080
    npm test       # proves every puzzle, about a second

## Deploy

The `site/` folder is the whole game. Copy it to any static host.

For GitHub Pages, set **Settings > Pages > Source** to **GitHub Actions**. Every
push to `main` is then tested and deployed by `.github/workflows/pages.yml`.

## Layout

| Path | Contents |
|---|---|
| `site/js/rules.js` | The rule language: texts, meaning, cells |
| `site/js/puzzles.js` | The puzzles, as data |
| `site/js/state.js` | Game state, without any page code |
| `site/js/app.js` | The page |
| `tools/` | Solver, difficulty grader and puzzle search (never shipped) |
| `tests/` | Puzzle proofs and state tests |

## What the tests prove about each puzzle

- It has exactly one answer, meaning one grid and one set of lies. Two solvers
  that share no search code agree on this.
- No true rule can be left out.
- It can be solved without a supposition inside a supposition.
- The finale consists of exactly the lies exposed before it.

## Making puzzles

    node tools/finale.mjs 1 50        # seed, seconds
    node tools/generate.mjs 4 1 45    # slot, seed, seconds

Work backwards: choose a finale, enter its rules as the lies in
`tools/generate.mjs`, search each slot, then pick by hand. `steps` counts the
suppositions a careful solver needs. It orders puzzles by difficulty but does not
predict solving time; only playtesting does.

Fonts are under the SIL Open Font License, see `site/fonts/LICENSES.txt`.
