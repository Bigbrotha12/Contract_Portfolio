# Merkle Airdrop

**Category:** DeFi — Token Distribution
**Source:** [`src/airdrop/AirdropClaim.sol`](../src/airdrop/AirdropClaim.sol)
**Tests:** [`test/B_Airdrop.t.sol`](../test/B_Airdrop.t.sol)
**Deploy scripts:** [`script/Airdrop.s.sol`](../script/Airdrop.s.sol), [`script/MerkleTreeUtils.s.sol`](../script/MerkleTreeUtils.s.sol)

## Overview

A pull-based (claim-style) airdrop. Instead of pushing tokens to every
recipient — which costs gas for the sponsor regardless of participation —
the sponsor deposits a single batch of tokens and publishes a **Merkle root**
that commits to the full recipient/amount table. Users then claim their own
allocation by presenting a Merkle proof.

The claim contract (`AirdropClaim`) is generic over the token: it interacts with
any ERC20 through `setAirdropToken`.

## How it works

1. The sponsor computes the Merkle tree from `(address, amount)` pairs using
   `MerkleTreeUtils`, deploys `AirdropClaim(merkleRoot, deadlineBlocks)`, and
   registers the token via `setAirdropToken`.
2. The sponsor deposits the total allocation with `depositERC20`.
3. Users call `claim(to, amount, proof)`; the proof is verified against the
   stored root with OpenZeppelin's `MerkleProof`. One claim per address.
4. After the deadline passes, the owner can recover unclaimed tokens via
   `recoverERC20`.

## Key functions

| Function        | Access | Behaviour                                       |
|-----------------|--------|-------------------------------------------------|
| `claim`         | public | Verifies proof and transfers the claimed amount |
| `depositERC20`  | public | Funds the airdrop contract                      |
| `setAirdropToken`| owner  | Sets the ERC20 to be distributed                |
| `recoverERC20`  | owner  | Withdraws unclaimed funds after the deadline    |

## Design decisions

- **Gas efficiency** — the sponsor pays one deposit transaction instead of one
  per recipient; users pay for their own claims.
- **Immutable commitment** — the Merkle root is fixed at construction; the
  sponsor cannot alter who is entitled to what after deployment.
- `MerkleTreeUtils` builds a value-sorted tree so proofs verify against
  OpenZeppelin's `MerkleProof` (`_hashPair` value-sorting).

## Security considerations

- The deadline is measured in **blocks** (`block.number`), which is deterministic
  on the same chain but not comparable across chains.
- `recoverERC20` is only callable after the deadline, preventing sponsors from
  withdrawing a live airdrop.
- Claim replay is prevented by the `hasClaimed` map.

## Running

```shell
# Tests
forge test --match-path test/B_Airdrop.t.sol

# Build the tree + deploy (uses script/MerkleTreeUtils.s.sol)
forge script script/Airdrop.s.sol --rpc-url <RPC> --broadcast
```