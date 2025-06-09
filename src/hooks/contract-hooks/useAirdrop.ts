import IAirdrop from "@/services/contracts-interface/IAirdrop";
import IAirdropHook from "@/services/contracts-interface/IAirdropHook";
import { AirdropData } from "@/types/contracts-types/airdrop/AirdropData";
import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { useEffect, useState } from "react";

export const useAirdrop = (
    account: string, 
    network: NetworkName, 
    controller: IAirdrop, 
    mnemonic?: string
): [string, boolean, IAirdropHook, Map<string, W3Transaction>, string] => {
    
    const [airdropList, setAirdropList] = useState<AirdropData>();
    const [claimed, setClaimed] = useState<boolean>(false);
    const [amount, setAmount] = useState<string>('0');
    const [error, setError] = useState<string>("");
    const [transactions, setTransactions] = useState<Map<string, W3Transaction>>(new Map<string, W3Transaction>());
    
    const updateAirdropList = (key: NetworkName, value: Array<{ to: string, amount: string }>) => {
        let entry: Map<NetworkName, Array<{to: string, amount: string}>> = 
            airdropList ? new Map(airdropList) : new Map<NetworkName, Array<{to: string, amount: string}>>();
        let updatedEntry = entry.set(key, value);

        setAirdropList(updatedEntry);
        localStorage.setItem("AirdropData", JSON.stringify(Array.from(updatedEntry.entries())));
    }

    const airdrop = {
        async claim(creator: string): Promise<void> {
            let data: AirdropData | null = null;
            if (airdropList) {
                data = airdropList;
            } else {
                let storage = localStorage.getItem("AirdropData");
                let storedData = storage ? new Map<NetworkName, Array<{ to: string, amount: string }>>(JSON.parse(storage)) : null;
                if (storedData) {
                    setAirdropList(storedData);
                    data = storedData;
                }
            }
            
            if (data && data.get(network) && /^0x[a-fA-F0-9]{40}$/.test(creator)) {
                let [txError] = await controller.AirdropClaim(creator, account, amount, data.get(network)!, transactionWatcher, mnemonic, network);
                if (txError !== null) { setError(txError.reason); }
            } else {
                setError("Claim attempt failed due to invalid parameters. Ensure your airdrop list has been set for the current network.");
            }
        },

        async createAirdrop(data: Array<{ to: string, amount: string }>): Promise<void> {
            let localAirdrop: Array<{ to: string, amount: string }> = data;
            if (localAirdrop) {
                let [txError] = await controller.AirdropNewRecipients(localAirdrop, transactionWatcher, mnemonic, network);
                if (txError !== null) {
                    setError(txError.reason);
                    return;
                }

                try { updateAirdropList(network, localAirdrop); }
                catch (error) { setError("Unable to store airdrop data."); }
            }
        },

        async hasClaimed(address: string): Promise<boolean> {
            let [viewError, status] = await controller.AirdropHasClaimed(address, mnemonic, network);
            if (viewError !== null) {
                setError(viewError.reason);
                return false;
            } else if (status !== null) {
                return status;
            }  
            return false;
        },

        checkAddress(address: string): string {
            let data: AirdropData | null = null;
            if (airdropList) {
                data = airdropList;
            } else {
                let storage: string | null = localStorage.getItem("AirdropData");
                let storedData = storage ? new Map<NetworkName, Array<{ to: string, amount: string }>>(JSON.parse(storage)) : null;
                if (storedData) {
                    setAirdropList(storedData);
                    data = storedData;
                }
            }
            
            if (data && data.get(network) && /^0x[a-fA-F0-9]{40}$/.test(address)) {
                return data.get(network)!.find(entry => entry.to === address)?.amount || "0";
            } else {
                return "0";
            }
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
            if (account && network) {
                let amountChecked = airdrop.checkAddress(account);
                setAmount(amountChecked);
                setClaimed(await airdrop.hasClaimed(account));
            }  
        })();
        
    }, [account, network, transactions]);
    return [amount, claimed, airdrop, transactions, error];
}
