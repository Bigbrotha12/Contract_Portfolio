# Security review

**Date:** 24 December 2026
**Scope:** everything in `src/`, `script/Deploy.s.sol`, and the bridge attester in `../worker/`
**Type:** internal review, done with AI assistance (Claude). It is not an independent audit by a security firm.

The contracts are testnet demonstrations. Do not use them with real funds as they are.

## Method

- Line-by-line review, followed by a second review by a separate AI reviewer that was not shown the first one's conclusions
- Unit, fuzz and invariant tests, with about 98% line coverage of `src/`
- Static analysis with Slither 0.11.6
- A rehearsal of the deployment on a fork of Base Sepolia, including a coin flip through Chainlink's live VRF wrapper

## Findings that were fixed

| Severity | Contract | Problem | Fix |
|---|---|---|---|
| Medium | Attester | Only the first transfer in a batched transaction was signed, so the others could not be delivered | Every transfer in the transaction is signed |
| Medium | `TokenBridge` | The free faucet made it cheap to use up the daily limit and block deliveries for everyone | The limit is 100 times higher |
| Low | `TokenBridge` | Someone with a leaked attester key could use up future nonces and block honest transfers even after key rotation | Deliveries are tracked by message digest instead of nonce |
| Low | `StakingRewards` | Rewards streamed while nobody was staked were stuck forever | They roll into the next program |
| Low | `FamiliarV1` | Strangers could fill someone's collection | Only the collection owner can mint |
| Low | `Deploy.s.sol` | Replaying the CREATE2 deployment on the second chain could make the script fail | Existing contracts are reused, and the script can resume |

## Accepted risks

- **The attester is trusted.** Whoever holds its key can mint DEMO up to the daily limit, every day, until the owner pauses the bridge or replaces the key. A production bridge would need several independent signers or a light client.
- **Confirmations are shallow.** The attester waits 30 blocks on Base Sepolia and 6 on Ethereum Sepolia, about a minute each. A deeper reorganisation could leave a mint without its burn. Waiting for finality would take around 15 minutes, which is too slow for a demo.
- **The faucet is free.** Its cooldown is per address, so anyone can collect more with several addresses. Supply figures and the bridge limit should be read with that in mind.
- **The coin flip depends on one Chainlink contract** whose address can't be changed. If Chainlink retires it, new flips stop and open bets become refundable. The contract has to be redeployed.
- **A very late oracle answer favours the player.** After 25 hours a player could see a losing answer before it settles and take the refund instead.

## Slither

No high or medium findings remain. Two strict-equality warnings in `StakingRewards` are false positives and are marked in the code. The low-severity notes that remain are timestamp comparisons, which only need accuracy to within minutes, and missing zero-address checks in the `FamiliarFactory` constructor, which only the deploy script calls.
