# Smart Contract Portfolio

Production-oriented smart contracts as the centerpiece of a developer
portfolio, accompanied by a Next.js portfolio site and an interactive
**contract explorer** for connecting a wallet and calling the contracts.

## Repository layout

```
Contract_Portfolio/
├── contracts/              # Foundry workspace — the main content
│   ├── src/                #   contract sources (one folder per sample)
│   ├── test/               #   Foundry test suites (44 passing tests)
│   ├── script/             #   deployment scripts (incl. DeployAll)
│   ├── docs/               #   per-contract documentation
│   └── lib/                #   git submodules (forge-std, OZ, chainlink)
├── src/                    # Next.js portfolio site + contract explorer
│   ├── app/explorer/       #   interactive contract explorer
│   └── config/             #   wagmi config + deployment addresses
└── .github/workflows/      # CI: forge fmt + build + test
```

## Contracts

| # | Category            | Contract                     | Docs                        |
|---|---------------------|------------------------------|-----------------------------|
| 1 | DeFi · Token        | ERC20 Demo Token             | [contracts/docs/erc20.md](contracts/docs/erc20.md) |
| 2 | DeFi · Airdrop      | Merkle Airdrop               | [contracts/docs/merkle-airdrop.md](contracts/docs/merkle-airdrop.md) |
| 3 | Infrastructure      | Cross-Chain Bridge Gateway   | [contracts/docs/ibc-bridge.md](contracts/docs/ibc-bridge.md) |
| 4 | DeFi · Staking      | Staking Rewards              | [contracts/docs/staking.md](contracts/docs/staking.md) |
| 5 | GameFi · Oracle     | Chainlink VRF Coin Flip      | [contracts/docs/oracle.md](contracts/docs/oracle.md) |
| 6 | GameFi · NFT        | Upgradeable NFT + IMX        | [contracts/docs/upgradable-nft.md](contracts/docs/upgradable-nft.md) |

Start at [contracts/README.md](contracts/README.md) for the full index.

## Getting started

### Prerequisites

- [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge`, `cast`, `anvil`)
- Node.js 18+

### Contracts

```shell
# Pull pinned dependencies
git submodule update --init --recursive

cd contracts
forge build
forge test
```

### Portfolio site

```shell
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Contract explorer

Connect a wallet and interact with all six contracts at **`/explorer`**. The
page exposes a curated set of read and write functions per contract and resolves
their addresses from `src/config/deployments.ts`.

To run it against a local Anvil node:

```shell
# 1. Start a local chain
anvil

# 2. Deploy every contract (uses Anvil's default account #0)
cd contracts
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  forge script script/DeployAll.s.sol --rpc-url http://127.0.0.1:8545 --broadcast
cd ..

# 3. Export the deployed addresses to the frontend config
npm run deploy:addresses

# 4. Run the site and open /explorer
npm run dev
```

In the explorer, connect the **Demo Wallet** (or an injected wallet pointed at
the Anvil RPC) using the same private key. Try the airdrop: `faucet` → `approve`
→ `depositERC20` → `claim` (empty proof, since the demo tree has a single
recipient). The NFT reads go through the proxy and require a non-admin account.

> Regenerate contract ABIs after changing the contracts with `npm run wagmi`
> (writes `src/generated.ts`).

## CI

`.github/workflows/test.yml` runs `forge fmt --check`, `forge build --sizes`,
and `forge test` on every push and pull request.