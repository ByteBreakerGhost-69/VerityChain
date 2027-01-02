#!/usr/bin/env bash
# Bangun image, jalankan dengan PostgreSQL dalam mode produksi, periksa, lalu bersihkan semuanya.
set -euo pipefail
cd "$(dirname "$0")/../.."
export DB_PASSWORD=$(openssl rand -hex 16) COMPOSE_PROJECT_NAME=vc-uji
[ -e server/.env ] && { echo "server/.env sudah ada. Uji ini tidak menyentuhnya; jalankan di salinan bersih."; exit 1; }
selesai() { docker compose logs app --tail 30 || true; docker compose down -v --timeout 15 || true; rm -f server/.env; }
trap selesai EXIT
printf 'NODE_ENV=production\nAPP_ORIGIN=https://contoh.id\nMAIL_PAUSED=1\nINLINE_JOBS=1\nMASTER_KEYS=uji:%s\nINDEX_KEY=%s\n' "$(openssl rand -base64 32)" "$(openssl rand -base64 32)" > server/.env
docker compose up -d --build --wait --wait-timeout 240
u=http://127.0.0.1:8787
curl -fsS $u/readyz; echo
curl -fsS $u/ | grep -q '<div id="root">'
curl -fsSI $u/ | grep -i 'strict-transport-security'
curl -fsSI $u/ | grep -i "content-security-policy"
[ "$(curl -s -o /dev/null -w '%{http_code}' $u/api/auth/sessions)" = 401 ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'origin: https://jahat.id' -H 'content-type: application/json' -d '{}' $u/api/auth/login)" = 403 ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'origin: https://contoh.id' -H 'content-type: application/json' -d "$(printf '{"email":"uji@contoh.id","name":"Uji Docker","password":"%s","terms":"%s"}' "$(openssl rand -hex 12)" "$(curl -fsS $u/api/site | grep -oE '"terms":"[^"]+"' | cut -d'"' -f4)")" $u/api/auth/register)" = 503 ]
[ "$(curl -sI $u/ | grep -ci '^last-modified')" = 0 ]
[ "$(docker compose exec -T app id -u)" != 0 ]
[ -z "$(docker compose exec -T app sh -c 'ls -a /app/server | grep -E "^\.env|test|ops" || true')" ]
awal=$(date +%s); docker compose stop -t 15 app; [ $(( $(date +%s) - awal )) -lt 12 ] || { echo "GAGAL: tidak berhenti dengan rapi"; exit 1; }
echo "LOLOS: image produksi berjalan, tidak sebagai root, dan berhenti dengan rapi"
