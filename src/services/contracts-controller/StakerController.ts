// import { TransactionError } from "@/types/Error";
// import { NetworkName } from "@/types/NetworkName";
// import { W3Transaction } from "@/types/W3Transaction";
// import { Network } from "@/types/Network";
// import IStaker from "@/services/contracts-interface/IStaker";


// export default class StakerController implements IStaker {
    
//     /**
//      * Transaction function. Transfer DEMO tokens from user to Staker contract.
//      * @param amount number of DEMO tokens to deposit.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async StakeAddFunds(
//         amount: string, 
//         callback: (hash: string, tx: W3Transaction
//         ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {
            
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Staker")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let parsedAmount = ethers.utils.parseEther(amount);
//         try {
//             let tx = await (contract as Staker).stake(parsedAmount);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Transaction function. Withdraws DEMO tokens currently deposited in Staker contract.
//      * @param amount number of tokens to withdraw.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async StakeWithdrawFunds(
//         amount: string, 
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Staker")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         console.log(amount);
//         let parsedAmount = ethers.utils.parseEther(amount);
//         console.log(parsedAmount);
        
//         try {
//             let tx = await (contract as Staker).withdraw(parsedAmount);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }] };
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Transaction function. Claim earned DEMO tokens held in contract.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async StakeClaimReward(
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Staker")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let tx = await (contract as Staker).getReward();
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * View function. Queries contract for balance of DEMO tokens deposited to contract.
//      * @returns number of tokens deposited to contract, or error in case of JSON-RPC issues.
//      */
//     async StakeCheckStake(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Staker")!, mnemonic, networkName);
//         if (web3Artifact === null) { console.log("Error obtaining web3 artifacts."); return [web3Error, null]; }

//         let [signer,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
        
//         try {
//             let balance = await (contract as Staker).balanceOf(await signer.getAddress());
//             return [null, ethers.utils.formatEther(balance)];
//         } catch (error) {
//             console.error(error);
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }, null]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }

//     /**
//      * View function. Queries contract for number of tokens earned by user.
//      * @returns number of tokens earned by user, or error in case of JSON-RPC issues.
//      */
//     async StakeCheckReward(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Staker")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [signer,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let reward = await (contract as Staker).earned(await signer.getAddress());
//             return [null, ethers.utils.formatEther(reward)];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }
// }