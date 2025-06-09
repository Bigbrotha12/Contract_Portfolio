// import ILottery from "@/services/contracts-interface/ILottery";
// import { TransactionError } from "@/types/Error";
// import { NetworkName } from "@/types/NetworkName";
// import { W3Transaction } from "@/types/W3Transaction";

// export default class LotteryController implements ILottery {

//     /**
//      * Transaction function. Transfers DEMO tokens from user to CoinFlip contract.
//      * @param amount DEMO tokens to be transferred.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC error.
//      */
//     async FlipperAddFunds(
//         amount: string, 
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Flipper")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let parsedAmount = ethers.utils.parseEther(amount);
        
//         try {
//             let tx = await (contract as CoinFlipper).placeBet(parsedAmount);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) return [{ code: 10, reason: "Request rejected by user." }];
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         } 
//     }

//     /**
//      * Transaction function. Initiates coin flip game and oracle query.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async FlipperFlipCoin(
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Flipper")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let tx = await (contract as CoinFlipper).startCoinFlip();
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Transaction function. Withdraws DEMO tokens held in contract.
//      * @param amount number of tokens to withdraw from contract.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async FlipperWithdrawFunds(
//         amount: string, 
//         callback: (hash: string, tx: W3Transaction
//         ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {
            
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Flipper")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let parsedAmount = ethers.utils.parseEther(amount);

//         try {
//             let tx = await (contract as CoinFlipper).payOut(parsedAmount);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * View function. Queries amount of DEMO tokens held in contract.
//      * @returns current token balance held in CoinFlip contract.
//      */
//     async FlipperCheckFunds(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Flipper")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [signer,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
       
//         try {
//             let balance = await (contract as CoinFlipper).getPlayerBalance(await signer.getAddress());
//             return [null, ethers.utils.formatEther(balance)];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }
// }