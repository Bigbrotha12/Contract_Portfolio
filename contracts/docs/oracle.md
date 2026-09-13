# Oracle-enabled Coin Flip Game

**Category:** GameFi — Chainlink VRF
**Source:** [`src/oracle/CoinFlipper.sol`](../src/oracle/CoinFlipper.sol)
**Tests:** [`test/G_OracleContract.t.sol`](../test/G_OracleContract.t.sol)
**Deploy script:** [`script/CoinFlipper.s.sol`](../script/CoinFlipper.s.sol)

## Overview

A coin-flip gambling game whose randomness comes from **Chainlink VRF v2**. The
contract manages its own VRF subscription (create, add consumer, fund) and uses
the oracle's random word to decide win/lose. Using a tamper-proof oracle
prevents the game operator or any single player from influencing the outcome.

## How it works

1. The contract is deployed pointing at a VRF coordinator, key hash, LINK token,
   and the demo token used for bets. The constructor creates and joins a VRF
   subscription.
2. A player `placeBet(amount)` — the bet is burned from the player and credited
   to their in-game balance.
3. The player calls `startCoinFlip()`, which issues a VRF randomness request and
   marks the player as awaiting a response.
4. The oracle callback `fulfillRandomWords` resolves the flip: a win doubles the
   player's balance; a loss zeroes it.
5. The player calls `payOut()` to mint their remaining balance back as tokens.

## Key functions

| Function              | Access | Behaviour                                          |
|-----------------------|--------|----------------------------------------------------|
| `placeBet`            | public | Burns a bet and credits the player's balance       |
| `startCoinFlip`       | public | Requests randomness from VRF                       |
| `fulfillRandomWords`  | oracle | Resolves win/lose from the random word             |
| `payOut`              | public | Mints the player's balance back as tokens          |
| `subscribe`           | owner  | Creates/joins a VRF subscription                   |
| `fundOracle`          | owner  | Funds the subscription with LINK                   |
| `unsubscribe`         | owner  | Removes the consumer and cancels the subscription  |

## Design decisions

- **Verifiable randomness** — the game operator never sees the random number
  before a bet is locked in, so outcomes cannot be manipulated.
- **Auto-subscription** — the contract creates its own subscription at deploy
  time, removing a manual coordinator setup step for the demo.
- **Burn/mint model** — like the staking demo, bets are burned and payouts are
  minted so the contract needs no external bankroll.

## Security considerations

- **Do not call external contracts inside the VRF callback** — `fulfillRandomWords`
  only updates storage and emits an event (the gas-checksum pattern).
- The demo uses `VRFCoordinatorV2Mock` in tests; the deploy script wires a real
  coordinator/key hash.
- Tests treat the win/lose outcome as random and assert invariants (balance is
  either doubled or zeroed) rather than exact payout amounts.

## Running

```shell
# Tests
forge test --match-path test/G_OracleContract.t.sol

# Deploy
forge script script/CoinFlipper.s.sol --rpc-url <RPC> --broadcast
```