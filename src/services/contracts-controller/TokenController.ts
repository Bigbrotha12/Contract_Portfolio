// import IToken from "@/services/contracts-interface/IToken";
// import { NetworkName } from "@/types/NetworkName";
// import { W3Transaction } from "@/types/W3Transaction";
// import { TransactionError } from "@/types/Error";

// export default class TokenController implements IToken {
//     GetTokens(callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {
//         throw new Error("Method not implemented.");
//     }
//     GetTokenBalance(address?: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         throw new Error("Method not implemented.");
//     }
    
   
//     /**
//      * Transactional function. Mints new DEMO token to the user's connected account.
//      * @param callback transaction event handler.
//      * @returns error in case of RPC-JSON network issues.
//      */
//     async GetTestTokens(callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Token")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }
        
//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let tx = await (contract as DemoToken).faucet();
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) return [{ code: 10, reason: "Request rejected by user." }];
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * View Function. Queries token contract for the balance of the provided address or user's address.
//      * @param address [option] address to be queried. Defaults to user's connected account.
//      * @returns token balance.
//      */
//     async GetTestTokenBalance(address?: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Token")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [signer, , contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let rawBalance = await (contract as DemoToken).balanceOf(address || await signer.getAddress());
//             return [null, ethers.utils.formatEther(rawBalance)];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }
// }