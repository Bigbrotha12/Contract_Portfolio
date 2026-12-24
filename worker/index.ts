import { createPublicClient, http, isHash, isHex, type PublicClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { contractAddress, getPair } from "../src/config/networks";
import { attest } from "./attest";

interface Env {
  ATTESTER_PRIVATE_KEY?: string;
  NETWORK?: string;
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api/attest") return json({ error: "Not found" }, 404);
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);

    const { main, remote } = getPair(env.NETWORK);
    const chainId = Number(url.searchParams.get("chainId"));
    const hash = url.searchParams.get("tx") ?? "";
    const [source, destination] =
      chainId === main.chain.id ? [main, remote] : chainId === remote.chain.id ? [remote, main] : [];
    if (!source || !destination) return json({ error: "Unsupported chain" }, 400);
    if (!isHash(hash)) return json({ error: "Invalid transaction hash" }, 400);

    const key = env.ATTESTER_PRIVATE_KEY;
    if (!key || !isHex(key)) return json({ error: "The attester is not configured" }, 503);

    try {
      const result = await attest({
        client: createPublicClient({ chain: source.chain, transport: http(source.rpc) }) as PublicClient,
        account: privateKeyToAccount(key),
        hash,
        sourceChainId: source.chain.id,
        destinationChainId: destination.chain.id,
        sourceBridge: contractAddress(source.chain.id, "TokenBridge"),
        destinationBridge: contractAddress(destination.chain.id, "TokenBridge"),
        requiredConfirmations: source.confirmations,
      });
      return json(result);
    } catch (error) {
      console.error("attest failed", (error as Error).message);
      return json({ error: "The source chain could not be read. Try again shortly." }, 502);
    }
  },
};
