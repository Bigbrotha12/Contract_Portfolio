import { useCallback, useState } from "react";
import { type Abi, type Address, BaseError, ContractFunctionRevertedError, erc20Abi, type Hash, type TransactionReceipt, UserRejectedRequestError } from "viem";
import { getClient, getNetwork } from "./chain";
import { amount, duration } from "./format";
import { refreshAll } from "./live";
import { useWallet } from "./wallet";

export interface Call {
  chainId: number;
  address: Address;
  abi: Abi;
  functionName: string;
  args?: readonly unknown[];
  value?: bigint;
  /** ERC20 allowance the call needs. An approval is sent first when it is too low. */
  spends?: { token: Address; amount: bigint };
}

export type TxState =
  | { phase: "idle" }
  | { phase: "wallet" | "mining"; step: string; hash?: Hash; chainId: number }
  | { phase: "done"; hash: Hash; chainId: number }
  | { phase: "error"; message: string };

const revertMessages: Record<string, (args: readonly unknown[]) => string> = {
  DemoToken__FaucetCooldown: ([at]) =>
    `The faucet pays out once an hour. Try again in ${duration(Math.max(1, Math.ceil(Number(at) - Date.now() / 1000)))}.`,
  ERC20InsufficientBalance: () => "You don't have enough DEMO. Use the faucet first.",
  StakingRewards__InsufficientStake: ([staked]) => `You have only ${amount(staked as bigint)} DEMO staked.`,
  CoinFlip__FlipPending: () => "Your previous flip is still waiting for its result.",
  CoinFlip__InvalidStake: () => "Bets must be between 1 and 50 DEMO.",
  CoinFlip__InsufficientBankroll: () => "The contract can't cover that bet right now. Try a smaller one.",
  CoinFlip__InsufficientFee: () => "The oracle fee went up. Try again.",
  CoinFlip__NotRefundable: () => "This flip can't be refunded yet.",
  MerkleAirdrop__AlreadyClaimed: () => "This address has already claimed.",
  MerkleAirdrop__InvalidProof: () => "The proof doesn't match the root stored on-chain.",
  MerkleAirdrop__Expired: () => "This airdrop has closed.",
  TokenBridge__AlreadyDelivered: () => "This transfer has already been delivered.",
  TokenBridge__InvalidAmount: () => "Transfers must be between 0 and 1,000 DEMO.",
  TokenBridge__DailyLimitExceeded: () => "The bridge reached its daily limit. Deliver this transfer tomorrow.",
  EnforcedPause: () => "The bridge is paused.",
  Familiar__SoldOut: () => "This collection is full.",
  Familiar__MaxLevel: () => "This familiar is already at the top level.",
};

export function explainError(error: unknown, chainId: number): string {
  if (error instanceof BaseError) {
    if (error.walk((e) => e instanceof UserRejectedRequestError)) return "You cancelled the request in your wallet.";
    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError && revert.data) {
      return revertMessages[revert.data.errorName]?.(revert.data.args ?? []) ?? `The contract refused: ${revert.data.errorName}.`;
    }
    if (/insufficient funds|exceeds the balance/i.test(error.message)) {
      return `You need a little test ETH on ${getNetwork(chainId).name} to pay for gas.`;
    }
    return error.shortMessage;
  }
  if ((error as { code?: number }).code === 4001) return "You cancelled the request in your wallet.";
  return (error as Error).message || "Something went wrong. Try again.";
}

export function useTx() {
  const { account, clientFor } = useWallet();
  const [state, setState] = useState<TxState>({ phase: "idle" });

  const send = useCallback(
    async (call: Call): Promise<TransactionReceipt | undefined> => {
      const { chainId, spends } = call;
      const client = getClient(chainId);

      const submit = async (request: Omit<Call, "chainId" | "spends">, step: string) => {
        setState({ phase: "wallet", step, chainId });
        const wallet = await clientFor(chainId);
        await client.simulateContract({ ...request, account } as never);
        const hash = await wallet.writeContract({ ...request, account, chain: wallet.chain } as never);
        setState({ phase: "mining", step, hash, chainId });
        const receipt = await client.waitForTransactionReceipt({ hash });
        if (receipt.status !== "success") throw new Error("The transaction failed on-chain. Nothing was changed.");
        return receipt;
      };

      try {
        if (!account) throw new Error("Connect a wallet first");
        if (spends) {
          const allowance = await client.readContract({
            address: spends.token, abi: erc20Abi, functionName: "allowance", args: [account, call.address],
          });
          if (allowance < spends.amount) {
            await submit(
              { address: spends.token, abi: erc20Abi as Abi, functionName: "approve", args: [call.address, spends.amount] },
              "Step 1 of 2: approve the exact amount",
            );
          }
        }
        const { chainId: _, spends: __, ...request } = call;
        const receipt = await submit(request, spends ? "Final step: send the transaction" : "Send the transaction");
        setState({ phase: "done", hash: receipt.transactionHash, chainId });
        refreshAll();
        return receipt;
      } catch (error) {
        setState({ phase: "error", message: explainError(error, chainId) });
        return undefined;
      }
    },
    [account, clientFor],
  );

  return { state, send, busy: state.phase === "wallet" || state.phase === "mining" };
}
