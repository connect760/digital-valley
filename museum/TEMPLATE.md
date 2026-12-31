# Adding exhibits and wings

- **A wing** is an entry in `data/museum.json` (`wings`) plus a file `data/wing-<id>.json` with the same shape
  as `wing-physics.json`. Set `"open": true` when its exhibits have passed `REVIEW.md`.
- **An exhibit** is one object in a wing file: profile, timeline, contributions, context, school (kind
  `historical` or `theme`), signature (the chamber's hologram type in `scene.js`), demo (a key in `demos.js`),
  lab (a Digital Science Lab model name), library, and fellow (greeting, starters, facts).
- The chamber layout in `scene.js` (`buildChambers`) places any number of exhibits along a hall; each chamber
  keeps the same architecture and takes its own colour, hologram and School of Thought wall from its data.
- Re-import the roster with `node museum/tools/import-roster.mjs <roster.txt>`; reviewed exhibits are matched by name.
- Fellows need no new model: every fellow uses the one on-device engine and loads only its exhibit's facts.
