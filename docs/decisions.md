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
