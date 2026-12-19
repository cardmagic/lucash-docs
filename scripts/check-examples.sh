#!/usr/bin/env bash

set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
lsc="${LSC:-lsc}"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT

failures=0
checked=0

write_examples() {
  local page="$1" folder="$2"
  awk -v folder="$folder" '
    /^```bash/ {
      inside = 1
      count++
      file = "example-" count ".lsh"
      expected = 0
      for (i = 2; i <= NF; i++) {
        if ($i ~ /^file=/) file = substr($i, 6)
        if ($i == "lsc-errors") expected = 1
      }
      path = folder "/" file
      print file "\t" expected "\t" NR > (folder "/.examples")
      next
    }
    inside && /^```/ { inside = 0; close(path); next }
    inside { print > path }
  ' "$page"
}

for page in "$root"/src/content/docs/*.md; do
  name="$(basename "$page" .md)"
  folder="$work/$name"
  mkdir -p "$folder"
  write_examples "$page" "$folder"
  [[ -f "$folder/.examples" ]] || continue
  while IFS=$'\t' read -r file expected line; do
    checked=$((checked + 1))
    status=0
    output="$(cd "$folder" && "$lsc" "$file" 2>&1)" || status=$?
    if [[ "$status" -ne "$expected" ]]; then
      failures=$((failures + 1))
      echo "FAIL $name.md:$line ($file): lsc exited with $status, expected $expected"
      if [[ -n "$output" ]]; then
        sed 's/^/    /' <<<"$output"
      fi
    fi
  done <"$folder/.examples"
done

echo "check-examples: $checked examples, $failures failed"
[[ "$failures" -eq 0 ]]
