# ERC20 Demo Token

**Category:** DeFi — Token Standard
**Source:** [`src/erc20/DemoToken.sol`](../src/erc20/DemoToken.sol)
**Tests:** [`test/A_DemoToken.t.sol`](../test/A_DemoToken.t.sol)
**Deploy script:** [`script/DemoToken.s.sol`](../script/DemoToken.s.sol)

## Overview

A minimal ERC20 token used as the shared asset across the other demonstration
contracts (airdrop, staking, bridge, oracle game). It adds two small access
controls on top of OpenZeppelin's ERC20:

- **Minter whitelist** — only addresses granted `s_whitelist` status can call
  `mintTo` and `burnFrom`. This is how the staker, bridge, and game contracts
  gain the power to mint/burn tokens on behalf of users.
- **Owner-managed whitelist** — only the owner (`s_owner`, set at construction)
  can grant/revoke minter status via `changeMinter`.
- **Public faucet** — `faucet()` mints 10 tokens to any caller. This is
  deliberately open so the demo contracts can be exercised without a treasury.

## Design decisions

- The token is intentionally simple — it is the *base* for the portfolio's
  demos, not a production token. Business logic lives in the contracts that use it.
- `burnFrom` requires the caller (not the token owner) to be whitelisted, which
  mirrors how application contracts (e.g. a staking contract) burn users' tokens
  during deposits.

## Key functions

| Function      | Access   | Behaviour                                   |
|---------------|----------|---------------------------------------------|
| `mintTo`      | minter   | Mints tokens to a recipient                 |
| `burnFrom`    | minter   | Burns tokens from an address                |
| `changeMinter`| owner    | Grants/revokes minter status                |
| `faucet`      | public   | Mints 10 tokens to the caller               |

## Security considerations

- The faucet is unrestricted by design — do not ship it to production without a
  rate limit or removal.
- Minting is not capped; production deployments should bound supply.

## Running

```shell
# Tests
forge test --match-path test/A_DemoToken.t.sol

# Deploy
forge script script/DemoToken.s.sol --rpc-url <RPC> --broadcast
```