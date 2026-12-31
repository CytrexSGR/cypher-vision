#!/bin/bash
# merge.sh <branch>: merge into the current checkout. Resolves the usual conflicts in src/boot.js (merge_boot.py), stops
# loudly when anything else conflicts, a conflict marker is left or a source file does not parse.
[ $# = 1 ] || { echo "usage: merge.sh <branch>" >&2; exit 2; }
TOOLS=$(dirname "$(readlink -f "$0")")
cd "$(git rev-parse --show-toplevel)" || exit 1
if ! git merge --no-edit -q "$1" >/dev/null 2>&1; then
    [ -f "$(git rev-parse --git-path MERGE_HEAD)" ] || { echo "merge.sh: git would not start the merge (git merge $1 says why)" >&2; exit 1; }
    if git diff --name-only --diff-filter=U | grep -qx src/boot.js; then python3 -B "$TOOLS/merge_boot.py" || exit 1; git add src/boot.js; fi
    U=$(git diff --name-only --diff-filter=U); [ -z "$U" ] || { echo "CONFLICT: $U"; exit 1; }
    git commit -q --no-edit || exit 1
fi
if grep -rn "^<<<<<<< \|^>>>>>>> " src tools; then echo "CONFLICT MARKERS LEFT"; exit 1; fi
for f in src/*.js; do node --check "$f" || { echo "DOES NOT PARSE: $f"; exit 1; }; done
git log --oneline -1
