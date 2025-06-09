import IStaker from "@/services/contracts-interface/IStaker";
import IStakerHook from "@/services/contracts-interface/IStakerHook";
import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { useEffect, useState } from "react";

export const useStaker = (
    account: string, 
    network: NetworkName, 
    controller: IStaker, 
    mnemonic?: string
): [string, string, IStakerHook, Map<string, W3Transaction>, string] => {

    const [userBalance, setUserBalance] = useState<string>("0");
    const [rewardBalance, setRewardBalance] = useState<string>("0");
    const [error, setError] = useState<string>("");
    const [transactions, setTransactions] = useState<Map<string, W3Transaction>>(new Map<string, W3Transaction>());
    const Staker: IStakerHook = {
        async stakeTokens(amount: string): Promise<void> {
            let [txError] = await controller.StakeAddFunds(amount, transactionWatcher, mnemonic, network);
            if (txError) { setError(txError.reason); }
        },
        async claimReward(): Promise<void> {
            let [txError] = await controller.StakeClaimReward(transactionWatcher, mnemonic, network);
            if (txError) { setError(txError.reason); }
        },
        async withdrawStake(amount?: string): Promise<void> {
            let [txError] = await controller.StakeWithdrawFunds(amount || userBalance, transactionWatcher, mnemonic, network);
            if (txError) { setError(txError.reason); }
        }
    }

    function transactionWatcher(hash: string, transaction: W3Transaction): void {
        if (transaction) {
            let newState = new Map(transactions);
            setTransactions(newState.set(hash, transaction));
        }
    }

    useEffect(() => {
        (async () => {
            let [viewUError, uBalance] = await controller.StakeCheckStake(mnemonic, network);
            let [viewRError, rBalance] = await controller.StakeCheckReward(mnemonic, network);
            if (viewUError) {
                console.log("Error attempting to obtain staked balance.");
                setError(viewUError.reason);
                return;
            } else if (uBalance) {
                setUserBalance(uBalance);
            }
            if (viewRError) {
                console.log("Error attempting to obtain reward balance.");
                setError(viewRError.reason);
                return;
            } else if (rBalance) {
                setRewardBalance(rBalance);
            }
        })();
    }, [account, network, transactions]);

    return [userBalance, rewardBalance, Staker, transactions, error];
}