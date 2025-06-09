import { Contracts, Networks } from "@/app/application/constants";
import IBridge from "@/services/contracts-interface/IBridge";
import IBridgeHook from "@/services/contracts-interface/IBridgeHook";
import { Network } from "@/types/Network";
import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { useEffect, useState } from "react";

export const useBridge = (
    account: string, 
    network: NetworkName, 
    controller: IBridge, 
    mnemonic?: string
): [Map<NetworkName, { source: number, nonce: string }>, IBridgeHook, Map<string, W3Transaction>, string] => {

    const [pendingNonces, setPendingNonces] = useState<Map<NetworkName, { source: number, nonce: string }>>(new Map<NetworkName, { source: number, nonce: string }>());
    const [error, setError] = useState<string>("");
    const [transactions, setTransactions] = useState<Map<string, W3Transaction>>(new Map<string, W3Transaction>());
    
    const bridge: IBridgeHook = {
        async prepareSendTransaction(destNetwork: Network, amount: string): Promise<void> {
            let [txError] = await controller.BridgeSendTx(destNetwork.id, amount, transactionWatcher, mnemonic, network);
            if (txError) { setError(txError.reason); }
        },
        async completeSendTransaction(): Promise<void> {
            let sender = pendingNonces.get(network)!;
            let [txError] = await controller.BridgeCompleteTransfer(sender.source, sender.nonce, transactionWatcher, mnemonic, network);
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
        // check pending transactions whenever account, network, or transactions change.
        // check every network for pending transactions
        if (!pendingNonces.get(network)) {
            Contracts.get("Bridge")!.instances.find(async instance => {
                let chain = Networks.get(instance.network)!;
                let [viewError, pendingNonce] = await controller.BridgeGetPending(chain.name, chain.rpcUrl, mnemonic, network);
                if (viewError) {
                    setError(viewError.reason);
                    return false;
                }

                if (pendingNonce) {
                    let newState = new Map(pendingNonces);
                    setPendingNonces(newState.set(network, { source: chain.id, nonce: pendingNonce }));
                    return true;
                }
            });
        }
    }, [account, network, transactions]);

    return [pendingNonces, bridge, transactions, error];
}