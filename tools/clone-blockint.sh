#!/usr/bin/env bash
set -euo pipefail
ROOT="${BLOCKINT_TOOLS_ROOT:-$(cd "$(dirname "$0")/.." && pwd)/tools}"
ORG="${BLOCKINT_GITHUB_ORG:-daemon-blockint-tech}"
mkdir -p "$ROOT"
REPOS=(
  garak
  promptfoo
  inspect_ai
  modelaudit
  evil-mcp-server
  ARES-v3
  Agentic-Enteprises-Skill
)
for repo in "${REPOS[@]}"; do
  dest="$ROOT/$repo"
  if [[ -d "$dest/.git" ]]; then
    echo "skip (exists): $dest"
    continue
  fi
  echo "clone: $ORG/$repo -> $dest"
  git clone --depth 1 "https://github.com/$ORG/$repo.git" "$dest" || echo "warn: clone failed $repo"
done
echo "tools root: $ROOT"
