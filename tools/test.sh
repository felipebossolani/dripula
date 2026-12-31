#!/bin/sh
# Builds, then runs every suite side by side: Blood, JavaScript and headless browser.
# Each suite has its own time limit, so a stuck one fails instead of hanging.
set -eu
cd "$(dirname "$0")/.."

sh tools/build.sh
PATH="$HOME/.blood/bin:$PATH"
if ! command -v clang >/dev/null 2>&1; then
  BLOOD_CC="${BLOOD_CC:-$(ls /usr/bin/clang-[0-9]* | sort -V | tail -1)}"
  export BLOOD_CC
fi

mkdir -p tests/out
logs=$(mktemp -d tests/out/logs-XXXXXX)
trap 'rm -rf "$logs"' EXIT
pids=""
start() {
  name=$1
  shift
  (timeout 120 "$@" >"$logs/$name.log" 2>&1) &
  pids="$pids $name:$!"
}

start blood blood test
for file in tests/*.test.mjs; do
  start "$(basename "$file" .test.mjs)" node --test --test-reporter=spec "$file"
done

failed=0
for entry in $pids; do
  name=${entry%%:*}
  if wait "${entry##*:}"; then
    echo "ok   $name"
  else
    echo "FAIL $name"
    cat "$logs/$name.log"
    failed=1
  fi
done
exit $failed
