# Dripula

You are a starving vampire trapped in a castle. You eat drops of blood, but you
also bleed, and the ghosts follow the scent.

Dripula is a browser maze game. All game logic is written in
[Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly; the
page around it is plain JavaScript.

**Status:** in development.

## Requirements

- Blood **0.0.28** (pinned in `package.blood`)
- clang 16 or newer and `wasm-ld`
- Node 22 or newer, for the dev server and the tests
- Google Chrome, for the layout tests

Install the pinned compiler:

```sh
curl -fsSL https://blood-lang.org/install.sh -o install.sh
sh install.sh --version 0.0.28
export PATH="$HOME/.blood/bin:$PATH"
```

## Run it

```sh
sh tools/build.sh        # builds web/game.wasm and reports its size
node tools/serve.mjs     # http://localhost:8123
```

The build script runs:

```sh
blood build dripula --target wasm32-unknown-unknown --emit cdylib --release -o web/game.wasm
```

## Test it

```sh
sh tools/test.sh             # builds, then runs every suite
node tools/playtest.mjs      # a bot plays in headless Chrome; screenshots in tests/out/
```

## Layout

| Path | What it is |
|---|---|
| `src/` | The simulation in Blood. Integers only, fixed 60 Hz step |
| `src/tuning.blood` | Every gameplay number |
| `web/` | The page: input, drawing and copy in plain JavaScript |
| `web/i18n/` | All copy, in English, Brazilian Portuguese and Spanish |
| `docs/rules.md` | The rules and what the references taught |

## Credits

Created by Felipe Bossolani:
[X](https://x.com/felipebossolani) ·
[GitHub](https://github.com/felipebossolani)
