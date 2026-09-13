# Staking Application

**Category:** DeFi — Staking Rewards
**Source:** [`src/staking/Staker.sol`](../src/staking/Staker.sol)
**Tests:** [`test/E_Staker.t.sol`](../test/E_Staker.t.sol)
**Deploy script:** [`script/Staker.s.sol`](../script/Staker.s.sol)

## Overview

A staking rewards contract in the style of the Synthetix `StakingRewards` design.
Users deposit a staking token and earn a reward token over a fixed duration
configured by the admin.

## How it works

1. The admin deploys the contract with a staking token, a reward token, and an
   admin address, then configures the program:
   - `setRewardsDuration(duration)` — duration in seconds.
   - `setRewardAmount(amount)` — total rewards to distribute over the duration.
     This starts the program and cannot be changed while it is active.
2. Users `stake(amount)` (tokens are burned from the user by the contract) and
   accrue rewards continuously via `earned(user)`.
3. Users call `getReward()` to claim accrued rewards and `withdraw(amount)` to
   unstake.

## Key functions

| Function             | Access | Behaviour                                             |
|----------------------|--------|-------------------------------------------------------|
| `stake`              | public | Deposits stake, starts earning                        |
| `withdraw`           | public | Unstakes tokens (rewards claimed separately)          |
| `getReward`          | public | Mints accrued reward tokens                           |
| `earned`             | public | Returns pending rewards for an account                |
| `setRewardsDuration` | owner  | Sets reward period (only when no program is active)   |
| `setRewardAmount`    | owner  | Funds the reward rate and starts the program          |

## Design decisions

- **Time-weighted rewards** — `rewardPerToken()` distributes `rewardRate`
  per second across the total staked supply; rewards are proportional to
  amount and time staked.
- **Burn/mint accounting** — stakes are burned from users and re-minted on
  withdrawal, and rewards are minted on claim. The contract itself never holds
  tokens, which keeps the demo self-contained.
- **Program immutability** — reward parameters cannot be changed once a program
  is active (`Staker__StillActive`), preventing mid-program manipulation.

## Security considerations

- The contract must be granted **minter status on both tokens** for
  stake/reward flows (see the deploy script and test `setUp`).
- Rewards are calculated against `block.timestamp`; tests advance time with
  `vm.warp`, not block numbers.

## Running

```shell
# Tests
forge test --match-path test/E_Staker.t.sol

# Deploy
forge script script/Staker.s.sol --rpc-url <RPC> --broadcast
```