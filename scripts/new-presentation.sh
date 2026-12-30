#!/usr/bin/env bash
# Starts a presentation on its own branch, from the current master (or main).
# Usage: bash scripts/new-presentation.sh my-talk "Title of the talk"
set -euo pipefail

name=${1:-}
title=${2:-$name}
if [[ ! $name =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
  echo 'Usage: bash scripts/new-presentation.sh my-talk "Title of the talk"' >&2
  echo 'The name becomes the web address: letters, digits, dots, dashes and underscores.' >&2
  exit 1
fi

cd "$(git rev-parse --show-toplevel)"
if [[ -n $(git status --porcelain) ]]; then
  echo 'Commit or stash your changes first.' >&2
  exit 1
fi
base=master
git rev-parse -q --verify refs/heads/master >/dev/null || base=main
if git ls-tree --name-only "$base" | grep -qx -- "$name" || [[ $name == presentations ]]; then
  echo "\"$name\" is already used as an address on the website. Pick another name." >&2
  exit 1
fi

git switch -c "$name" "$base"
# the title goes into HTML, and through sed
safe=$(printf '%s' "$title" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/[\\&|]/\\&/g')
sed "s|Starter deck|$safe|g" starter.html > index.html
git add index.html
git commit -qm "Start presentation: $title"
echo "Branch $name is ready. Edit index.html, then: git push -u origin $name"
