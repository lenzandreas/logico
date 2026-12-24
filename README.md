# Logico

Three rough prototypes for a logic game with simple rules and puzzles that look
impossible at first. They exist to find out which one feels best.

| Prototype | Idea | Files |
|---|---|---|
| Hang by a Thread | Wind a rope around nails so that the picture falls when certain nails are pulled | `thread-core.js`, `thread.js` |
| Entangled Rings | Turn two rings that share beads until every bead is home | `rings-core.js`, `rings.js` |
| The Lockbox | Slide crossing rods to free the red one; two blocks never share a square | `lockbox-core.js`, `lockbox.js` |

In `site/js`, each `*-core.js` holds the rules and levels without page code. The
other file draws the prototype and handles input.

    npm start      # http://localhost:8080
    npm test       # proves that every level can be solved (contains spoilers)

`site/` is the whole game: no server, build step or dependencies. Copy it to any
static host. For GitHub Pages, set **Settings > Pages > Source** to **GitHub
Actions**; every push to `main` is then tested and deployed.

An earlier game, Liar's Grid, was replaced. It is in the history at `13b1dc8`.
