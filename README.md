# Smart Contract Portfolio

Production-oriented smart contracts with an interactive **contract explorer**
(Next.js site) for connecting a wallet and calling the contracts. Browser
interactions use the lean **viem + window.ethereum** stack (no wallet-SDK
framework); reads work before any wallet is connected.

## Repository layout

```
Contract_Portfolio/
├── contracts/              # Foundry workspace — the main content
│   ├── src/                #   contract sources (one folder per sample)
│   ├── test/               #   Foundry test suites (44 passing tests)
│   ├── script/             #   deployment scripts (incl. DeployAll)
│   ├── docs/               #   per-contract documentation
│   └── lib/                #   git submodules (forge-std, OZ, chainlink)
├── src/                    # Next.js contract explorer
│   ├── app/                #   root page: wallet connect + contract UI
│   ├── components/         #   explorer UI (viem + window.ethereum)
│   └── config/             #   ABIs, specs, deployment addresses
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

### Website

```shell
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
```

## Contract explorer

The root page (`/`) is the contract explorer: connect a wallet and interact
with all six contracts. The page exposes a curated set of read and write
functions per contract and resolves their addresses from
`src/config/deployments.ts`.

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

# 4. Run the site
npm run dev
```

Browser reads and writes are plain viem calls via your injected wallet's
`window.ethereum`; connect with the button in the header and approve the chain
in your wallet. Try the airdrop: `faucet` → `approve` → `depositERC20` → `claim`
(empty proof, since the demo tree has a single recipient). The NFT reads go
through the proxy and require a non-admin account.

> Regenerate contract ABIs after changing the contracts with `npm run abis` (writes `src/config/abis.ts`).

## CI

`.github/workflows/test.yml` runs `forge fmt --check`, `forge build --sizes`,
and `forge test` on every push and pull request.
