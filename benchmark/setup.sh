#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=.git/boutique
revision=cd1cb59f6fce3e2ccf08be7cea743e3784932d73
if [[ ! -d "$root" ]]; then
  git clone --depth 1 --branch v0.10.3 --filter=blob:none --sparse https://github.com/GoogleCloudPlatform/microservices-demo.git "$root"
fi
[[ "$(git -C "$root" rev-parse HEAD)" == "$revision" ]]
git -C "$root" sparse-checkout set src/paymentservice src/currencyservice protos
[[ -z "$(git -C "$root" status --porcelain)" ]]
for service in currencyservice paymentservice; do
  npm ci --prefix "$root/src/$service" --ignore-scripts --no-audit --no-fund --legacy-peer-deps
done
