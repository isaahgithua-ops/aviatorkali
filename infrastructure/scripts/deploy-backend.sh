#!/usr/bin/env bash
set -euo pipefail

repository_root=/var/www/spotybet-hemmes
backend_root="$repository_root/backend"

cd "$repository_root"
git fetch origin main
git checkout main
git merge --ff-only origin/main

cd "$backend_root"
npm ci --omit=dev
pm2 reload spotybet-be --update-env

for attempt in {1..15}; do
  if curl --fail --silent --show-error http://127.0.0.1:3023/api/health >/dev/null; then
    exit 0
  fi
  sleep 1
done

exit 1
