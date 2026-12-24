#!/usr/bin/env bash
# Bring the latest Claude-site design (artifact "Digital Valley — Milky Way") into the website.
# Usage: .sync/sync-from-claude.sh /path/to/new-claude-index.html [/path/to/claude/usa]
# 1. Three-way merge of world.html (the 3D world): website (ours) + last synced Claude version (base) + new Claude version (theirs),
#    so website-only features (sign-in, Supabase, Charter, Academy, brief) are kept.
# 2. Copies the Planet America folder (usa/), keeping the website's own people-model and link settings.
# 3. Records the new Claude version as the base for next time.
set -euo pipefail
NEW="$1"; USA="${2:-}"; cd "$(dirname "$0")/.."
cp world.html /tmp/dv-web.html
if git merge-file -p /tmp/dv-web.html .sync/claude-index.html "$NEW" > /tmp/dv-merged.html; then echo "world.html merged cleanly"; else echo "world.html has conflicts: resolve the <<<<<<< blocks in world.html"; fi
cp /tmp/dv-merged.html world.html
if [ -n "$USA" ]; then
  for f in src/street/people.js src/street/offices.js; do cp "usa/$f" "/tmp/dv-keep-$(basename $f)"; done
  rsync -a --exclude 'vendor/three/GLTFLoader.js' "$USA"/ usa/
  echo "usa/ copied: re-check usa/src/street/people.js and offices.js for website settings (ON_CLAUDE / SITE)"
fi
cp "$NEW" .sync/claude-index.html
echo "Done. Test locally (python3 -m http.server), then commit on a branch and open a pull request."
