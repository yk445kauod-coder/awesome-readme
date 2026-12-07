#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node ../../dist/cli.js --root . init --force
node ../../dist/cli.js --root . verify
node ../../dist/cli.js --root . score
node ../../dist/cli.js --root . motion --template brag --title "Hello Awesome" --score 100 --tests 1 --duration 20 --fps 4 --format svg,gif,html,poster --poster --force
