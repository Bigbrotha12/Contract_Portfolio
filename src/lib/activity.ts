import { type Abi, type Address, decodeEventLog, type Hash, type Hex, parseEventLogs } from "viem";
import { deployments } from "../generated/deployments";
import { getClient, main } from "./chain";

export interface Activity {
  id: string;
  name: string;
  args: Record<string, unknown>;
  hash: Hash;
  timestamp?: number;
}

interface ExplorerLog {
  topics: (Hex | null)[];
  data: Hex;
  index: number;
  transaction_hash: Hash;
  block_timestamp?: string;
}

const LIMIT = 6;

/** Latest events of a contract, newest first. Uses the explorer's index because public RPCs limit log history. */
export async function loadActivity(address: Address, abi: Abi, events: string[]): Promise<Activity[]> {
  const { explorer, chain } = main;
  if (explorer) {
    const response = await fetch(`${explorer}/api/v2/addresses/${address}/logs`);
    if (response.status === 404) return [];
    if (!response.ok) throw new Error("Explorer unavailable");
    const { items } = (await response.json()) as { items: ExplorerLog[] };
    return items
      .flatMap((log) => {
        try {
          const topics = log.topics.filter((t): t is Hex => t !== null) as [Hex, ...Hex[]];
          const event = decodeEventLog({ abi, topics, data: log.data });
          return [
            {
              id: `${log.transaction_hash}-${log.index}`,
              name: event.eventName as unknown as string,
              args: event.args as unknown as Record<string, unknown>,
              hash: log.transaction_hash,
              timestamp: log.block_timestamp ? Date.parse(log.block_timestamp) / 1000 : undefined,
            },
          ];
        } catch {
          return [];
        }
      })
      .filter((item) => events.includes(item.name))
      .slice(0, LIMIT);
  }
  const logs = await getClient(chain.id).getLogs({ address, fromBlock: BigInt(deployments[chain.id]?.block ?? 0) });
  return parseEventLogs({ abi, logs })
    .map((log) => {
      const { eventName, args } = log as unknown as { eventName: string; args: Record<string, unknown> };
      return { id: `${log.transactionHash}-${log.logIndex}`, name: eventName, args, hash: log.transactionHash! };
    })
    .filter((item) => events.includes(item.name))
    .reverse()
    .slice(0, LIMIT);
}
