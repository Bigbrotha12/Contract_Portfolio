#!/usr/bin/env bash
# Deploys the contracts to Base Sepolia and Ethereum Sepolia and verifies their source.
# Usage: scripts/deploy-contracts.sh <keystore-account> [salt]
# Pass a new salt to deploy a fresh set, for example after a testnet reset or a contract change.
set -euo pipefail
account=${1:?"Usage: scripts/deploy-contracts.sh <keystore-account> [salt]"}
export SALT=${2:-portfolio-1}
cd "$(dirname "$0")/.."

ATTESTER=$(node scripts/attester-key.mjs)
export ATTESTER
read -rsp "Password for keystore account '$account': " password && echo
sender=$(cast wallet address --account "$account" --password "$password")

declare -A rpcs=(
  [84532]=https://sepolia.base.org
  [11155111]=https://ethereum-sepolia-rpc.publicnode.com
)
for chain in 84532 11155111; do
  balance=$(cast balance "$sender" --rpc-url "${rpcs[$chain]}")
  if [ "$balance" = 0 ]; then
    echo "$sender has no test ETH on chain $chain. Fund it first. Nothing was deployed." >&2
    exit 1
  fi
done

cd contracts
for chain in 84532 11155111; do
  echo "Deploying to chain $chain from $sender"
  forge script script/Deploy.s.sol --rpc-url "${rpcs[$chain]}" --account "$account" --password "$password" \
    --sender "$sender" --broadcast --slow --verify --verifier sourcify
done
echo "Done. Commit contracts/deployments/*.json, then run: npm run deploy"
