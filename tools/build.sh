#!/bin/sh
# Builds web/game.wasm and reports its size. Fails above 50 KB gzipped or on any import.
set -eu
cd "$(dirname "$0")/.."

PATH="$HOME/.blood/bin:$PATH"
if [ -z "${BLOOD_CC:-}" ] && ! command -v clang >/dev/null 2>&1; then
  for v in 21 20 19 18 17 16; do
    if command -v "clang-$v" >/dev/null 2>&1; then BLOOD_CC="clang-$v"; export BLOOD_CC; break; fi
  done
fi
if [ -z "${BLOOD_WASM_LD:-}" ] && ! command -v wasm-ld >/dev/null 2>&1; then
  for v in 21 20 19 18 17 16; do
    if [ -x "/usr/lib/llvm-$v/bin/wasm-ld" ]; then BLOOD_WASM_LD="/usr/lib/llvm-$v/bin/wasm-ld"; export BLOOD_WASM_LD; break; fi
  done
fi

blood build dripula --target wasm32-unknown-unknown --emit cdylib --release -o web/game.wasm
node tools/size.mjs web/game.wasm
