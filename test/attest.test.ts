import { type Address, encodeAbiParameters, encodeEventTopics, recoverTypedDataAddress } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { describe, expect, it } from "vitest";
import { tokenBridgeAbi } from "../src/generated/abis";
import { attest, type AttestRequest } from "../worker/attest";

const account = privateKeyToAccount(`0x${"42".repeat(32)}`);
const source: Address = `0x${"aa".repeat(20)}`;
const destination: Address = `0x${"bb".repeat(20)}`;
const user: Address = `0x${"cc".repeat(20)}`;
const hash = `0x${"01".repeat(32)}` as const;

function sentLog(overrides: { nonce?: bigint; address?: Address; chainId?: bigint; bridge?: Address } = {}) {
  return {
    address: overrides.address ?? source,
    topics: encodeEventTopics({
      abi: tokenBridgeAbi,
      eventName: "Sent",
      args: { destinationChainId: overrides.chainId ?? 2n, nonce: overrides.nonce ?? 7n, sender: user },
    }),
    data: encodeAbiParameters(
      [{ type: "address" }, { type: "address" }, { type: "uint256" }],
      [overrides.bridge ?? destination, user, 500n],
    ),
  };
}

function run(logs: unknown[], { status = "success", head = 110n } = {}) {
  return attest({
    client: {
      getTransactionReceipt: async () => ({ status, logs, blockNumber: 100n }),
      getBlockNumber: async () => head,
    } as unknown as AttestRequest["client"],
    account, hash, sourceChainId: 1, destinationChainId: 2, sourceBridge: source, destinationBridge: destination,
    requiredConfirmations: 10,
  });
}

describe("attest", () => {
  it("signs a confirmed transfer for the destination bridge", async () => {
    const result = await run([sentLog()]);
    if (result.status !== "ready") throw new Error(result.status);
    const { signature, ...rest } = result.attestations[0]!;
    expect(rest).toMatchObject({ sourceChainId: 1, destinationChainId: 2, nonce: "7", amount: "500" });
    const signer = await recoverTypedDataAddress({
      domain: { name: "TokenBridge", version: "1", chainId: 2, verifyingContract: destination },
      types: {
        Transfer: [
          { name: "sourceChainId", type: "uint256" }, { name: "sourceBridge", type: "address" },
          { name: "nonce", type: "uint256" }, { name: "recipient", type: "address" },
          { name: "amount", type: "uint256" },
        ],
      },
      primaryType: "Transfer",
      message: { sourceChainId: 1n, sourceBridge: source, nonce: 7n, recipient: user, amount: 500n },
      signature,
    });
    expect(signer).toBe(account.address);
  });

  it("signs every transfer in a batched transaction", async () => {
    const result = await run([sentLog({ nonce: 0n }), sentLog({ nonce: 1n })]);
    if (result.status !== "ready") throw new Error(result.status);
    expect(result.attestations.map((a) => a.nonce)).toEqual(["0", "1"]);
  });

  it("waits for confirmations", async () => {
    expect(await run([sentLog()], { head: 108n })).toEqual({ status: "pending", confirmations: 9, required: 10 });
  });

  it.each([
    ["an event from another contract", [sentLog({ address: user })], {}],
    ["a transfer to another chain", [sentLog({ chainId: 3n })], {}],
    ["a transfer to another bridge", [sentLog({ bridge: user })], {}],
    ["a transaction without a transfer", [], {}],
    ["a reverted transaction", [sentLog()], { status: "reverted" }],
  ])("refuses %s", async (_, logs, options) => {
    expect(await run(logs, options)).toEqual({ status: "not-found" });
  });
});
