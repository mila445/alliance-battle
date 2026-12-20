#!/usr/bin/env bash
# Run only in an isolated Actions checkout. No secret or probe is written to Git.
set -euo pipefail
URL=https://alliance-battle.mi-la.workers.dev
wrangler=./node_modules/.bin/wrangler
probe=$(openssl rand -hex 24)
echo "::add-mask::$probe"
stage=prepare
mkdir -p test-results
report=test-results/server.txt
printf 'commit: %s\n' "${GITHUB_SHA:-local}" > "$report"
finish(){
  rc=$?
  trap - EXIT
  set +e
  git restore -- server/worker.js wrangler.toml
  if [[ $stage == gated ]]; then
    echo 'self-check or final deployment failed; rolling back' >> "$report"
    if "$wrangler" rollback --message "Restore previous service after failed verification"; then
      echo 'rollback: success' >> "$report"
    else
      echo 'rollback: failed; automatic maintenance expires in at most 5 minutes' >> "$report"
    fi
  fi
  for i in {1..20}; do
    code=$(curl -sS -m 12 -o /dev/null -w '%{http_code}' "$URL/" || true)
    [[ $code == 200 ]] && break
    sleep 6
  done
  printf 'phase: %s\nGET: %s\n' "$stage" "$code" >> "$report"
  [[ $code == 200 ]] || rc=1
  if [[ $rc == 0 ]]; then echo 'outcome: success' >> "$report"; else echo 'outcome: failure' >> "$report"; fi
  exit "$rc"
}
trap finish EXIT
node tests/base.mjs
node tests/backup.mjs
node tests/gateway.mjs
node tests/telegram.mjs
# Only the deployment build carries the temporary gate. In-flight Telegram payments stay reachable.
export PROBE="$probe"
node --input-type=module <<'JS'
import fs from 'node:fs';
const file='server/worker.js',src=fs.readFileSync(file,'utf8'),marker='if(C.MAINTENANCE)return fail';
if(!src.includes(marker))throw Error('maintenance hook missing');
const code='if(Date.now()<'+(Date.now()+300000)+' && req.headers.get("X-Deploy-Probe")!=="'+process.env.PROBE+'")return fail("maintenance",503);\n    ';
fs.writeFileSync(file,src.replace(marker,code+marker));
JS
unset PROBE
node ops/bind.mjs
stage=deploy
"$wrangler" deploy --keep-vars
stage=gated
git restore -- server/worker.js
# Wait for an actual maintenance response before probing the candidate.
# Cloudflare switches versions gradually: require three maintenance answers in a row.
hits=0
for i in {1..40}; do
  if curl -sS -m 5 "$URL/" | grep -q '"maintenance"'; then hits=$((hits+1)); [[ $hits -ge 3 ]] && break; else hits=0; fi
  sleep 3
done
[[ $hits -ge 3 ]]
echo 'maintenance: enabled' >> "$report"
curl -fsS -m 12 -H "X-Deploy-Probe: $probe" "$URL/" | grep -q 'сервер работает'
# With Telegram authentication the expected response to an unsigned guest is 401.
for path in api v2; do
  code=$(curl -sS -m 15 -o "$RUNNER_TEMP/probe.json" -w '%{http_code}' -H "X-Deploy-Probe: $probe" -H 'Content-Type: application/json' -d '{"guest":"selftest123","op":"state"}' "$URL/$path")
  node -e 'const v=require(process.argv[1]);if(!(process.argv[2]==="200"&&v.ok&&v.state?.res||process.argv[2]==="401"&&v.ok===false))process.exit(1)' "$RUNNER_TEMP/probe.json" "$code"
  echo "$path self-check: $code" >> "$report"
done
"$wrangler" deploy --keep-vars
stage=verify
curl --retry 30 --retry-delay 4 --retry-all-errors -fsS -m 10 "$URL/" | grep -q 'сервер работает'
echo 'maintenance: disabled' >> "$report"
stage=complete
