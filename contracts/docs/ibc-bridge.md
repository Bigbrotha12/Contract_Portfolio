# Cross-Chain Bridge Gateway

**Category:** Infrastructure — Cross-Chain Messaging
**Source:** [`src/ibc-bridge/IBC_Bridge.sol`](../src/ibc-bridge/IBC_Bridge.sol), [`src/ibc-bridge/EIP712X.sol`](../src/ibc-bridge/EIP712X.sol)
**Tests:** [`test/C_IBCBridge.t.sol`](../test/C_IBCBridge.t.sol)
**Deploy script:** [`script/IBC_Bridge.s.sol`](../script/IBC_Bridge.s.sol)

## Overview

A self-sovereign bridge gateway that lets a project move tokens across chains
without relying on a third-party bridge operator's security model. The contract
enforces the **on-chain security boundary**; a relayer is expected to carry the
message data between chains (relayer infrastructure is out of scope of this demo).

Messages are authenticated with **EIP-712 typed signatures** produced by the
source-chain gateway. Each receiving chain keeps a per-domain, per-user **nonce**
so a relayed message can only be applied once.

## How it works

1. The owner **registers a domain** for each foreign bridge endpoint
   (`registerDomain(name, version, chainId, verifier)`). Registration produces a
   per-chain domain hash; registering the host chain's own id is rejected.
2. A user calls `dataSend(receiver, amount, receivingChainId)`. The gateway
   burns the user's tokens, computes a nonce, and emits `DataSent` — the relayer
   observes this event and forwards it to the destination chain.
3. On the destination chain, `dataReceive(receiver, sendingChainId, amount,
   signature)` reconstructs the EIP-712 digest from the parameters, recovers the
   signer, and requires it to equal the registered verifier (`s_minter`). If
   valid, it mints the tokens to the receiver.

## Key functions

| Function        | Access | Behaviour                                              |
|-----------------|--------|--------------------------------------------------------|
| `registerDomain`| owner  | Registers a foreign chain's domain hash                |
| `changeDomain`  | owner  | Updates an existing foreign domain                     |
| `dataSend`      | public | Burns tokens, emits relay data for the destination     |
| `dataReceive`   | public | Verifies signature + nonce, mints tokens on this chain |
| `setToken`      | owner  | Sets the token managed by the gateway                  |
| `setMinter`     | owner  | Sets the verifier that signs relay messages            |

## Design decisions

- **EIP-712 typed data** — signatures cover the exact `(receiver, sendingChainId,
  receivingChainId, amount, nonce)` payload so parameters cannot be tampered with
  by the relayer or swapped across chains.
- **Nonce per receiver + chain pair** — the nonce is keyed on the receiver and
  the (sending, receiving) chain pair, so relayed messages cannot be replayed
  from a different caller or with a spoofed sending chain.
- **Burn/mint model** — tokens are burned on the source chain and minted on the
  destination, so supply never inflates across the bridge.
- `EIP712X` is an abstract base that couples EIP-712 domain management with
  `Ownable`; `IBC_Bridge` supplies the `Transaction` struct type hash.

## Security considerations

- The relayer is assumed honest-but-observable: it can censor messages but
  cannot forge them without the verifier's key.
- `dataReceive` recovers the signer from the EIP-712 digest directly (the digest
  is already `0x19 0x01` prefixed) and requires a low-s signature, as enforced by
  OpenZeppelin's `ECDSA`.

## Running

```shell
# Tests
forge test --match-path test/C_IBCBridge.t.sol

# Deploy (name, version, admin)
forge script script/IBC_Bridge.s.sol --rpc-url <RPC> --broadcast
```