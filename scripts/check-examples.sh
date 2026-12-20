#!/usr/bin/env bash

set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
lsc="${LSC:-lsc}"
lucash="${LUCASH:-$(dirname "$(command -v "$lsc")")/lucash}"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT

export LUCASH_GIT_MIRROR="$work/mirror" LUCASH_PROXY=direct LUCASH_SUMDB=off LUCASH_CACHE="$work/cache"
unset LUCASH_OFFLINE LUCASH_PRIVATE

publish_package() {
  local source="$1"
  local relative="${source#"$root/scripts/example-packages/"}"
  local path="${relative%@*}" version="${relative##*@}"
  local repository="$LUCASH_GIT_MIRROR/$path"
  mkdir -p "$repository"
  cp -R "$source/." "$repository/"
  git -C "$repository" init -q
  git -C "$repository" add -A
  git -C "$repository" -c user.name=example -c user.email=example@example.invalid -c commit.gpgsign=false commit -qm "v$version"
  git -C "$repository" -c tag.gpgsign=false tag "v$version"
  if [[ "$path" == github.com/* ]]; then
    echo "import \"gh:${path#github.com/}@$version\""
  else
    echo "import \"git:$path@$version\""
  fi
}

fill_package_cache() {
  local source
  for source in "$root"/scripts/example-packages/*/*/*@*; do
    [[ -d "$source" ]] || continue
    publish_package "$source"
  done >"$work/packages.lsh"
  "$lucash" "$work/packages.lsh"
}

fill_package_cache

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
