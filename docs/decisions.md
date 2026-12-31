# Decisions

Choices made without asking, all easy to undo.

| Stage | Decision | Why |
|---|---|---|
| 1 | i18n files live in `web/i18n/` | The page is served from `web/`, so they ship with it |
| 1 | `web/game.wasm` is not committed | It is a build output |
| 1 | The page owns the game state and passes a pointer to every call | Two games can run side by side, which the replay needs |
| 1 | Wiggling around one tile does not add scent | Otherwise a decoy would cost nothing |
| 1 | System monospace font, logo drawn as pixels | No font license, and every accent is covered |
| 2 | A rising blood moon counts as a mode change, so ghosts turn back | It is the clearest signal that the hunt flipped |
| 2 | Moons count as drops for clearing the night | One rule, no exceptions |
| 2 | The Sniffer ignores scent during scatter | The player gets the same pause from all four ghosts |
| 2 | Remaining drops are no longer in the HUD | The maze shows them, and score needs the room at 360 px |
| 3 | Campaign seeds were picked so that the test bot can beat all 20 nights | Proof that each one can be won |
| 3 | `name_key` in the campaign table is a number; the page turns 7 into `night.7` | WASM never returns text |
| 3 | A campaign run starts at any unlocked night, with three fresh lives | Losing never sends the player back to night 1 |
| 3 | `?seed=` accepts any text; words are hashed to a number | A link never breaks |
| 3 | Shared campaign results have no `?seed=` | That link opens a daily-style castle, which would be a different maze |
| 3 | Preview tags assume `https://felipebossolani.github.io/dripula/` | They need a full address; change it in `web/index.html` if the game lives elsewhere |
| 4 | The image shows the trail of the last night only | Each night is a different maze, so the trails cannot be laid over each other |
| 4 | Campaign images show the night's name instead of a seed | The seed would not open that castle |
| 4 | With reduced motion the replay is skipped; the button still plays it | The final picture is what matters |
| 4 | Danger is a heartbeat that speeds up; the Sniffer also shows a "!" when it is on a trail | The game stays fair with the sound off |
| 4 | `web/og.png` is committed | Previews need a file, and `tools/og-image.mjs` can redraw it |
| 5 | The trailer is made by `tools/trailer.mjs` from the real simulation, vertical (4:5), with the game's own copy and sounds | It fills a phone screen and stays true to the game |
| 5 | The READMEs show a silent animated picture that links to the video | GitHub does not play video files kept in the repository inside a README |
