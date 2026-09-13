# Upgradeable NFT with IMX Minting

**Category:** GameFi — Upgradeable NFTs / L2 Interop
**Source:** [`src/upgradable-nft/`](../src/upgradable-nft/)
**Tests:** [`test/F_UpgradableNFT.t.sol`](../test/F_UpgradableNFT.t.sol)
**Deploy script:** [`script/UpgradableNFT.s.sol`](../script/UpgradableNFT.s.sol)

## Overview

An upgradeable NFT collection (proxy pattern) with **role-based routing** to
different implementation contracts, plus an interface to **Immutable X (IMX)**,
a ZK-rollup L2, for minting.

A **transparent proxy** (`FamiliarProxy`) forwards calls based on the caller:

- the **admin** is routed to `FamiliarAdmin` (royalty management via ERC-2981),
- the **IMX gateway** is routed to `FamiliarIMX` (minting from the L2),
- **everyone else** is routed to `FamiliarLogic` (the ERC-721 NFT implementation).

The proxy is upgradeable: the owner can point the default route at a new logic
contract and re-initialize it in one step (`upgradeInit`).

## Architecture

```
FamiliarProxy  (Proxy + CommonStorage)
 ├── FamiliarLogic   (ERC721 + ERC2981 + IInitializable)   ← users
 ├── FamiliarAdmin   (ERC2981 setters)                     ← admin role
 └── FamiliarIMX     (ERC721 + Mintable/IMX)               ← IMX role
```

The storage layout lives in `CommonStorage` and is shared by all implementations,
which is what makes the proxy safe to upgrade.

## Key contracts

| Contract         | Responsibility                                    |
|------------------|---------------------------------------------------|
| `FamiliarProxy`  | Call forwarding, role routing, upgrades, admin    |
| `FamiliarLogic`  | NFT metadata, tokenURI, blueprint storage         |
| `FamiliarAdmin`  | Royalty management (`setDefaultRoyalty`, etc.)    |
| `FamiliarIMX`    | Minting interface for the IMX L2 gateway          |
| `IMXBridge/*`    | `Mintable`/`Minting` — parses IMX minting blobs   |

## Key functions (proxy)

| Function           | Access (ifAdmin) | Behaviour                                    |
|--------------------|------------------|----------------------------------------------|
| `upgradeInit`      | admin            | Validates + upgrades + initializes a target  |
| `changeAdmin`      | admin            | Transfers admin, inheriting admin routing    |
| `changeRouting`    | admin            | Re-routes a role to a new target             |
| `getRouting`       | admin            | Emits the current route for a role           |
| `getVersion`       | admin            | Emits the current logic version              |

## Design decisions

- **Transparent proxy** — admin calls hit the proxy functions; every other
  caller is delegated to the routed implementation. This avoids the
  function-selector collision problem of the legacy proxy pattern.
- **Interface-gated upgrades** — `upgradeInit` requires the new target to
  implement `IERC721`, `IERC721Metadata`, `IERC2981`, and `IInitializable`
  (`FamiliarProxy__MissingInterface` otherwise).
- **Change-of-admin continuity** — when admin changes, the new admin inherits
  the admin target's route so admin capabilities remain usable.
- **IMX blob format** — `Minting.split` parses the `{token_id}:{blueprint}`
  minting blob from the L2.

## Security considerations

- Implementations (other than `CommonStorage`) must not declare state variables,
  or upgrades will corrupt storage.
- The proxy rejects value transfers (`receive` reverts).
- Admin functions are gated by `ifAdmin`, so a non-admin calling e.g.
  `changeAdmin` is delegated to the logic contract (which reverts).

## Running

```shell
# Tests
forge test --match-path test/F_UpgradableNFT.t.sol

# Deploy
forge script script/UpgradableNFT.s.sol --rpc-url <RPC> --broadcast
```