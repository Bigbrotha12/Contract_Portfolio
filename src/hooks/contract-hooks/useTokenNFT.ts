import ITokenNFT from "@/services/contracts-interface/ITokenNFT";
import ITokenNFTHook from "@/services/contracts-interface/ITokenNFTHook";
import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { useEffect, useState } from "react";

export const useNFTToken = (
    account: string, 
    network: NetworkName, 
    controller: ITokenNFT, 
    mnemonic?: string
): [string, Array<{id: string, url: string, message: string}>, ITokenNFTHook, Map<string, W3Transaction>, string] => {

    const [userBalance, setUserBalance] = useState<string>("0");
    const [userTokens, setUserTokens] = useState<Array<{ id: string, url: string, message: string }>>([]);
    const [error, setError] = useState<string>("");
    const [transactions, setTransactions] = useState<Map<string, W3Transaction>>(new Map<string, W3Transaction>);
    
    const NFTToken: ITokenNFTHook = {
        async mint(message: string): Promise<void> {
            let [txError] = await controller.NFTMint(message, transactionWatcher, mnemonic, network);
            if (txError) { setError(txError.reason); }
        },

        async transfer(tokenId: string, recipient: string): Promise<void> {
            let [txError] = await controller.NFTTransfer(recipient, tokenId, transactionWatcher, mnemonic, network);
            if (txError) { setError(txError.reason); }
        },

        async checkOwner(tokenId: string): Promise<string> {
            let [viewError, owner] = await controller.NFTGetOwner(tokenId, mnemonic, network);
            if (viewError) {
                setError(viewError.reason);
                return "";
            } else if (owner) { return owner; }
            return "";
        }
    }

    function transactionWatcher(hash: string, transaction: W3Transaction): void {
        if (transaction) {
            let newState = new Map(transactions);
            setTransactions(newState.set(hash, transaction));
        }
    }

    useEffect(() => {
        // Check NFTs owned by user, fetch message and image.
        (async () => {
            let [viewAError, balance] = await controller.NFTBalance(account, mnemonic, network);
            if (viewAError) {
                setError(viewAError.reason);
                return;
            } else if (balance) {
                setUserBalance(balance);
            }
            
            let [viewTError, tokens] = await controller.NFTFetchAll(account, mnemonic, network);
            if (viewTError) {
                setError(viewTError.reason);
                return;
            } else if (tokens) {
                let metadata: Array<{ id: string, url: string, message: string }> = [];
                tokens.forEach(async token => {
                    let [viewDError, data] = await controller.NFTGetMetadata(token, mnemonic, network);
                    if (viewDError) {
                        setError(viewDError.reason);
                        return;
                    } else if (data) {
                        metadata.push({ id: token, url: data.url, message: data.message });
                    }
                });
                setUserTokens(metadata);
                }
        })();
    }, [account, network, transactions]);

    return [userBalance, userTokens, NFTToken, transactions, error];
}

