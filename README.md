# Dripula

**English** · [Português](README.pt-BR.md) · [Español](README.es.md)

![A castle maze painted with a trail of blood, next to the Dripula logo](web/og.png)

You are a starving vampire trapped in a castle. You eat drops of blood, but you
also bleed, and the ghosts follow the scent.

Dripula is a browser maze game. All game logic is written in
[Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly; the
page around it is plain JavaScript.

**Play it:** <https://felipebossolani.github.io/dripula/>

<a href="docs/media/trailer.en.mp4"><img src="docs/media/trailer.en.webp" width="360" alt="A run through the castle: the trail of blood, the Sniffer on the scent, a blood moon and the final painted maze"></a>

[Watch the trailer with sound](docs/media/trailer.en.mp4)

## How it plays

- **The trail:** every step leaves scent. Crossing a tile again makes it stronger, and hunger makes
  you bleed more.
- **The ghosts:** the Sniffer follows the strongest scent and eats it as it goes. The Ambusher cuts
  you off, the Warden guards the biggest group of drops, and the Coward only hunts from afar.
- **The trick:** eat to stay hidden, or walk a stretch twice to make a decoy and slip away.
- **Daily Castle:** the same new castle for everyone each day, with no last night. `?seed=` in the
  address opens any castle.
- **Campaign:** 20 nights across five wings.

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
node tools/fairness.mjs      # a bot plays night 1 of 1,000 castles and the whole campaign
node tools/og-image.mjs      # redraws the link preview, web/og.png
node tools/trailer.mjs       # renders the trailer into docs/media/ (needs ffmpeg)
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

Inspired by the maze games of the 80s. Not affiliated with Bandai Namco.

## License

[MIT](LICENSE). Third-party licenses are in [third_party](third_party/README.md).
