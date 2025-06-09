import IToken from "@/services/contracts-interface/IToken";
import ITokenHook from "@/services/contracts-interface/ITokenHook";
import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { useEffect, useState } from "react";

export const useTestToken = (
    account: string, 
    network: NetworkName, 
    controller: IToken, 
    externalTx: Map<string, W3Transaction>, 
    mnemonic?: string
): [string, ITokenHook, Map<string, W3Transaction>, string] => {
    
    const [amount, setAmount] = useState<string>('0');
    const [error, setError] = useState<string>("");
    const [transactions, setTransactions] = useState<Map<string, W3Transaction>>(new Map<string, W3Transaction>());
    
    const testToken: ITokenHook = {
        async faucet(): Promise<void> {
            let [txError] = await controller.GetTokens(transactionWatcher, mnemonic, network);
            if (txError) {
                console.error(txError);
                setError(txError.reason);
            }
        },
        async balance(address?: string): Promise<string> {
            let [viewError, balance] = await controller.GetTokenBalance(address, mnemonic, network);
            if (viewError !== null) {
                setError(viewError.reason);
                return "0";
            } else if (balance !== null) {
                return balance;
            }
            return "0";
        }
    }

    function transactionWatcher(hash: string, transaction: W3Transaction): void {
        if (transaction) {
            let newState = new Map(transactions);
            setTransactions(newState.set(hash, transaction));
        }
    }

    useEffect(() => {
        (async function checkBalance() {
            let balance = await testToken.balance(account);
            setAmount(balance);
        })();
        
    }, [account, network, transactions, externalTx]);

    return [amount, testToken, transactions, error];
}