# Contracts

A Foundry workspace with six demonstrations. See [SECURITY-REVIEW.md](SECURITY-REVIEW.md) for the review and the known limits.

| Demo | Source | What it shows |
|---|---|---|
| ERC20 token | [`src/token`](src/token) | Faucet, minter roles, EIP-2612 permits, two-step ownership |
| Staking rewards | [`src/staking`](src/staking) | Constant-cost reward accounting for any number of stakers |
| Merkle airdrop | [`src/airdrop`](src/airdrop) | Allowlists stored as one hash, with separate escrow per campaign |
| Cross-chain bridge | [`src/bridge`](src/bridge) | Burn and mint across chains with EIP-712 signed messages |
| Coin flip | [`src/oracle`](src/oracle) | Chainlink VRF v2.5 with direct funding and safe refunds |
| Upgradeable NFT | [`src/nft`](src/nft) | UUPS proxies, ERC-7201 storage and fully on-chain artwork |

## Build and test

Needs [Foundry](https://getfoundry.sh) 1.11 or later.

```shell
git submodule update --init
forge build
forge test
FOUNDRY_PROFILE=ci forge test   # more fuzz runs, as in CI
forge coverage --ir-minimum --no-match-coverage '(test|script)/'
```

`test/invariant` runs random sequences of valid actions across all contracts and checks that every token balance still covers what users are owed.

## Design notes

**Staking.** `rewardPerToken` only ever grows. Each account stores its value at the last interaction, so rewards are one subtraction and one multiplication. The full reward is transferred in before a program starts.

**Airdrop.** Leaves are `keccak256(keccak256(abi.encode(account, amount)))`, compatible with OpenZeppelin's `StandardMerkleTree`. Hashing twice keeps a leaf from being confused with an inner node.

**Bridge.** `send` burns tokens and emits `Sent`. The attester in [`../worker`](../worker) signs that event for the destination bridge, and anyone can submit the signature to `deliver`. The signature covers both chains, both bridges, the nonce, the recipient and the amount.

**Coin flip.** The player pays the VRF fee in ETH, so there is no subscription to keep funded. Twice the stake is reserved before the request goes out. The contract has no owner.

**NFT.** The factory deploys one ERC-1967 proxy per user. Version 2 adds state in its own ERC-7201 namespace, so it can't collide with version 1.

## Deploy

See the [main README](../README.md#deploy-to-testnet). `script/Deploy.s.sol` uses CREATE2, which gives the token and bridge the same address on both chains. Running it again skips whatever is already done.
