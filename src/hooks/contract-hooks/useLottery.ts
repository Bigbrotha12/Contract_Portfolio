import ILottery from "@/services/contracts-interface/ILottery";
import ILotteryHook from "@/services/contracts-interface/ILotteryHook";
import { WinState } from "@/types/contracts-types/lottery/WinState";
import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { useEffect, useState } from "react";

export const useLottery = 
    (
        account: string, 
        network: NetworkName, 
        controller: ILottery, 
        mnemonic?: string
    ): [
        string | undefined, 
        WinState, 
        ILotteryHook, 
        Map<string, W3Transaction>, 
        string
    ] => {
    const [funds, setFunds] = useState<string>("0");
    const [winState, setWinState] = useState<WinState>(WinState.NONE);
    const [error, setError] = useState<string>("");
    const [transactions, setTransactions] = useState<Map<string, W3Transaction>>(new Map<string, W3Transaction>());
    
    const coinFlipper: ILotteryHook = {
        async placeBet(amount: string): Promise<void> {
            let [txError] = await controller.FlipperAddFunds(amount, transactionWatcher, mnemonic, network);
            if (txError !== null) { setError(txError.reason); }
        },
        async flipCoin(): Promise<void> {
            let [txError] = await controller.FlipperFlipCoin(transactionWatcher, mnemonic, network);
            if (txError !== null) {
                setError(txError.reason);
                return;
            }
            winStatePolling();
        },
        async withdrawFunds(amount: string): Promise<void> {
            let [txError] = await controller.FlipperWithdrawFunds(amount, transactionWatcher, mnemonic, network);
            if (txError !== null) { setError(txError.reason); }
        }
    }

    async function winStatePolling() {
        let [viewError, newBalance] = await controller.FlipperCheckFunds(mnemonic, network);
        if (newBalance) {
            let balanceInt = parseInt(newBalance);
            let fundsInt = parseInt(funds);
            if (balanceInt > fundsInt) {
                console.log("Setting Win state to WON.");
                setWinState(WinState.WON);
            } else if (balanceInt < fundsInt) {
                console.log("Setting Win state to LOST.");
                setWinState(WinState.LOST);
            }
            if (parseInt(newBalance) == parseInt(funds)) {
                setTimeout(winStatePolling, 5000);
            }
            setFunds(newBalance);
        } else if(viewError) {
            setError(viewError.reason);
        }
    }

    function transactionWatcher(hash: string, transaction: W3Transaction): void {
        if (transaction) {
            let newState = new Map(transactions);
            setTransactions(newState.set(hash, transaction));
        }
    }

    useEffect(() => {
       // check user funds whenever account, network, or transactions change.
        (async () => {
            let [viewError, balance] = await controller.FlipperCheckFunds(mnemonic, network);
            if (balance) { setFunds(formatAmount(balance, 2)); }
            else if(viewError) { setError(viewError.reason); }
        })();
    }, [account, network, transactions]);

    return [funds, winState, coinFlipper, transactions, error];
}

function formatAmount(amount: string, decimals: number): string
{
    let decimalIndex = amount.indexOf(".");
    if (decimalIndex <= 0) { return amount; }
    
    let desiredLength = decimalIndex + decimals + 1;
    return amount.length > desiredLength ? amount.substring(0, desiredLength) : amount;
}