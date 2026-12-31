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

## Credits

Created by Felipe Bossolani:
[X](https://x.com/felipebossolani) ·
[GitHub](https://github.com/felipebossolani)
