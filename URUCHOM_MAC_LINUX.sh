#!/bin/sh
cd "$(dirname "$0")" || exit 1
printf 'DROP LAB: http://127.0.0.1:8765\n'
exec node server.mjs
