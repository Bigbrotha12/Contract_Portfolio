import { type Address, type Hex, type PublicClient, parseEventLogs } from "viem";
import type { PrivateKeyAccount } from "viem/accounts";
import { tokenBridgeAbi } from "../src/generated/abis";

export interface Attestation {
  sourceChainId: number;
  destinationChainId: number;
  nonce: string;
  recipient: Address;
  amount: string;
  signature: Hex;
}

export type AttestResult =
  | { status: "ready"; attestations: Attestation[] }
  | { status: "pending"; confirmations: number; required: number }
  | { status: "not-found" };

export interface AttestRequest {
  client: Pick<PublicClient, "getTransactionReceipt" | "getBlockNumber">;
  account: PrivateKeyAccount;
  hash: Hex;
  sourceChainId: number;
  destinationChainId: number;
  sourceBridge: Address;
  destinationBridge: Address;
  requiredConfirmations: number;
}

/** Signs every transfer in a confirmed transaction. Signs nothing that our own source bridge did not emit. */
export async function attest(request: AttestRequest): Promise<AttestResult> {
  const { client, account, hash, sourceChainId, destinationChainId, sourceBridge, destinationBridge } = request;

  let receipt;
  try {
    receipt = await client.getTransactionReceipt({ hash });
  } catch (error) {
    if ((error as Error).name === "TransactionReceiptNotFoundError") return { status: "not-found" };
    throw error;
  }
  if (receipt.status !== "success") return { status: "not-found" };

  const sent = parseEventLogs({ abi: tokenBridgeAbi, eventName: "Sent", logs: receipt.logs }).filter(
    (log) =>
      log.address.toLowerCase() === sourceBridge.toLowerCase() &&
      log.args.destinationChainId === BigInt(destinationChainId) &&
      log.args.destinationBridge.toLowerCase() === destinationBridge.toLowerCase(),
  );
  if (sent.length === 0) return { status: "not-found" };

  const confirmations = Number((await client.getBlockNumber({ cacheTime: 0 })) - receipt.blockNumber) + 1;
  if (confirmations < request.requiredConfirmations) {
    return { status: "pending", confirmations: Math.max(confirmations, 0), required: request.requiredConfirmations };
  }

  const attestations = await Promise.all(
    sent.map(async ({ args: { nonce, recipient, amount } }) => ({
      sourceChainId,
      destinationChainId,
      nonce: nonce.toString(),
      recipient,
      amount: amount.toString(),
      signature: await account.signTypedData({
        domain: {
          name: "TokenBridge", version: "1", chainId: destinationChainId, verifyingContract: destinationBridge,
        },
        types: {
          Transfer: [
            { name: "sourceChainId", type: "uint256" },
            { name: "sourceBridge", type: "address" },
            { name: "nonce", type: "uint256" },
            { name: "recipient", type: "address" },
            { name: "amount", type: "uint256" },
          ],
        },
        primaryType: "Transfer",
        message: { sourceChainId: BigInt(sourceChainId), sourceBridge, nonce, recipient, amount },
      }),
    })),
  );
  return { status: "ready", attestations };
}
