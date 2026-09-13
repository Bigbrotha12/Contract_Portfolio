# Smart Contract Samples

A Foundry workspace of production-oriented smart contracts, each paired with a
test suite and a deploy script. The contracts are the centerpiece of this
repository.

## Contract index

| # | Category       | Contract                        | Folder               | Docs                        |
|---|----------------|---------------------------------|----------------------|-----------------------------|
| 1 | DeFi · Token   | ERC20 Demo Token                | `src/erc20`          | [docs/erc20.md](docs/erc20.md) |
| 2 | DeFi · Airdrop | Merkle Airdrop                  | `src/airdrop`        | [docs/merkle-airdrop.md](docs/merkle-airdrop.md) |
| 3 | Infra · Bridge | Cross-Chain Bridge Gateway      | `src/ibc-bridge`     | [docs/ibc-bridge.md](docs/ibc-bridge.md) |
| 4 | DeFi · Staking | Staking Rewards                 | `src/staking`        | [docs/staking.md](docs/staking.md) |
| 5 | GameFi · Oracle| Chainlink VRF Coin Flip         | `src/oracle`         | [docs/oracle.md](docs/oracle.md) |
| 6 | GameFi · NFT   | Upgradeable NFT + IMX           | `src/upgradable-nft` | [docs/upgradable-nft.md](docs/upgradable-nft.md) |

## Dependencies

The workspace depends on three libraries, pinned as git submodules:

```shell
git submodule update --init --recursive
```

| Submodule                                          | Used for                       |
|----------------------------------------------------|--------------------------------|
| `foundry-rs/forge-std`                             | Test/script framework          |
| `OpenZeppelin/openzeppelin-contracts` (`v5.3.0`)   | ERC20, ERC721, EIP-712, Ownable|
| `smartcontractkit/foundry-chainlink-toolkit`       | Chainlink VRF v2 + mocks       |

## Build

```shell
forge build
```

## Test

```shell
forge test          # full suite
forge coverage      # coverage report
```

## Deploy

Each contract has a script under `script/`:

```shell
forge script script/<Contract>.s.sol --rpc-url <RPC_URL> --broadcast
```

To deploy **all** contracts to a local Anvil node in one step (used by the
frontend explorer):

```shell
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
  forge script script/DeployAll.s.sol --rpc-url http://127.0.0.1:8545 --broadcast
```

## Structure

```
contracts/
├── src/            # contract sources, one folder per sample
├── test/           # Foundry test suites
├── script/         # deployment scripts
├── docs/           # per-contract documentation
└── lib/            # git submodules (dependencies)
```

## CI

A GitHub Actions workflow (`.github/workflows/test.yml`) runs
`forge fmt --check`, `forge build --sizes`, and `forge test` on every push.