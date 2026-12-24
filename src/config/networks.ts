import type { Address, Chain } from "viem";
import { baseSepolia, foundry, sepolia } from "viem/chains";
import { deployments } from "../generated/deployments";

export interface Network {
  chain: Chain;
  name: string;
  rpc: string;
  /** Blocks to wait before the attester signs a transfer sent from this chain. */
  confirmations: number;
  explorer?: string;
  faucet?: string;
}

export type NetworkPair = { main: Network; remote: Network };

const localRemote = { ...foundry, id: 31338, name: "Local B" } satisfies Chain;

const pairs: Record<"testnet" | "local", NetworkPair> = {
  testnet: {
    main: {
      chain: baseSepolia,
      name: "Base Sepolia",
      rpc: "https://sepolia.base.org",
      confirmations: 30,
      explorer: "https://base-sepolia.blockscout.com",
      faucet: "https://docs.base.org/base-chain/tools/network-faucets",
    },
    remote: {
      chain: sepolia,
      name: "Ethereum Sepolia",
      rpc: "https://ethereum-sepolia-rpc.publicnode.com",
      confirmations: 6,
      explorer: "https://eth-sepolia.blockscout.com",
      faucet: "https://cloud.google.com/application/web3/faucet/ethereum/sepolia",
    },
  },
  local: {
    main: { chain: foundry, name: "Local A", rpc: "http://127.0.0.1:8545", confirmations: 1 },
    remote: { chain: localRemote, name: "Local B", rpc: "http://127.0.0.1:8546", confirmations: 1 },
  },
};

export function getPair(name: string | undefined): NetworkPair {
  return name === "local" ? pairs.local : pairs.testnet;
}

export function contractAddress(chainId: number, name: string): Address {
  const address = deployments[chainId]?.[name];
  if (typeof address !== "string") throw new Error(`${name} is not deployed on chain ${chainId}`);
  return address;
}
