# Smart contract demos

Six Solidity contracts on a public test network, with a site where anyone can use them. Tokens have no value.

**Try it:** https://contract-portfolio.rafael-mendoza64.workers.dev

- [`contracts/`](contracts): the contracts, their tests and the [security review](contracts/SECURITY-REVIEW.md)
- [`src/`](src): the site (React, Vite and viem), a static page that reads the chain directly
- [`worker/`](worker): a Cloudflare Worker that serves the site and signs bridge transfers

The main network is Base Sepolia. The bridge connects it to Ethereum Sepolia.

## Run it locally

Needs Node.js 22 and [Foundry](https://getfoundry.sh).

```shell
git submodule update --init
npm install
npm run local
```

This starts two local chains, deploys the contracts and serves the site at http://127.0.0.1:8787. Import one of Anvil's development keys into a browser wallet to use it. The coin flip page has a local-only button that plays the oracle.

## Test

```shell
npm test                     # Merkle tree and bridge attester
npm run typecheck
cd contracts && forge test
```

After changing a contract, run `forge build` in `contracts/` and then `npm run abis`.

## Deploy to testnet

1. Create a wallet used only for this, then send it test ETH on both networks. Allow 0.05 ETH on Ethereum Sepolia and 0.01 ETH on Base Sepolia.

   ```shell
   cast wallet new ~/.foundry/keystores portfolio
   ```

2. Deploy and verify the contracts. This also creates the bridge attester's key in `.attester.env`, which is ignored by Git.

   ```shell
   scripts/deploy-contracts.sh portfolio
   ```

3. Publish the site. This builds it with the new addresses and uploads the attester key as a Worker secret.

   ```shell
   npx wrangler login
   npm run deploy
   ```

4. Commit `contracts/deployments/*.json`.

If a testnet is reset or replaced, update `src/config/networks.ts` and the chain ids in `Deploy.s.sol`, then repeat the steps with a new salt: `scripts/deploy-contracts.sh portfolio portfolio-2`.
