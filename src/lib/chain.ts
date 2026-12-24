import { type Address, createPublicClient, http, type PublicClient } from "viem";
import { contractAddress, getPair, type Network } from "../config/networks";

export const IS_LOCAL = import.meta.env.MODE === "localnet";
export const { main, remote } = getPair(IS_LOCAL ? "local" : "testnet");

const clients = new Map<number, PublicClient>(
  [main, remote].map((network) => [
    network.chain.id,
    createPublicClient({
      chain: network.chain,
      transport: http(network.rpc, { batch: true }),
      pollingInterval: 2_000,
    }) as PublicClient,
  ]),
);

export function getClient(chainId: number): PublicClient {
  const client = clients.get(chainId);
  if (!client) throw new Error(`Unsupported chain ${chainId}`);
  return client;
}

export function getNetwork(chainId: number): Network {
  return chainId === remote.chain.id ? remote : main;
}

export function addressOf(name: string, chainId: number = main.chain.id): Address {
  return contractAddress(chainId, name);
}

export function explorerLink(chainId: number, kind: "address" | "tx", value: string): string | undefined {
  const explorer = getNetwork(chainId).explorer;
  return explorer && `${explorer}/${kind}/${value}`;
}
