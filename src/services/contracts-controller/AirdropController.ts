// import { W3Transaction } from "@/types/W3Transaction";
// import IAirdrop from "../contracts-interface/IAirdrop";
// import { TransactionError } from "@/types/Error";
// import { NetworkName } from "@/types/NetworkName";
// import { Network } from "@/types/Network";

// export default class AirdropController implements IAirdrop {

//     /**
//      * Transaction function. Generates and set a new Merkle root for the provided list of recipient data.
//      * @param recipients list of (address, amount) tuples which defines the airdrop beneficiaries.
//      * @param callback transaction event handler.
//      * @returns error in case of RPC-JSON network issues.
//      */
//     async AirdropNewRecipients(
//         recipients: { to: string, amount: string }[], 
//         callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName
//     ): Promise<[TransactionError | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Airdrop")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let parsedRecipients: Array<{ to: string, amount: string }> = recipients.map(entry => {
//             return {
//                 to: entry.to,
//                 amount: ethers.utils.parseEther(entry.amount).toString()
//             }
//         });
//         let root = Merkle.calculateMerkleRoot(Merkle.createLeaves(parsedRecipients));
//         try {
//             let tx = await (contract as AirdropDemo).createAirdrop(root);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) return [{ code: 10, reason: "Request rejected by user." }];
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Transactional function. Allows user to claim airdrop.
//      * @param creator address of airdrop sponsor needed by contract to locate Merkle root.
//      * @param address address of airdrop recipient. Must match exactly the airdrop data.
//      * @param amount number of tokens to be claimed. Must match exactly the airdrop data.
//      * @param data list of airdrop recipients used to calculate original Merkle root.
//      * @param callback transaction event handler.
//      * @returns error in case of RPC-JSON network issues.
//      */
//     async AirdropClaim(
//         creator: string, 
//         address: string, 
//         amount: string, 
//         data: { to: string; amount: string; }[], 
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Airdrop")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let parsedAmount = ethers.utils.parseEther(amount).toString();
//         let parsedData: Array<{ to: string, amount: string }> = data.map(entry => {
//             return {
//                 to: entry.to,
//                 amount: ethers.utils.parseEther(entry.amount).toString()
//             }
//         });
//         let index = parsedData.findIndex(entry => entry.to === address && entry.amount === amount);
//         if (index === -1) { return [{ code: 12, reason: "Provided entry not found in recipient list." }]; }
//         let proof = Merkle.calculateProof(Merkle.getLeafAtIndex(index, parsedData), Merkle.createLeaves(parsedData));
        
//         try {
//             let tx = await (contract as AirdropDemo).claim(creator, address, parsedAmount, proof);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * View function. Queries whether an account has already claimed airdrop sponsored by user.
//      * @param address address to be queried.
//      * @returns whether the given account has claimed airdrop or error in case of JSON-RPC issues.
//      */
//     async AirdropHasClaimed(address: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, boolean | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Airdrop")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [signer, , contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
        
//         try {
//             return [null, await (contract as AirdropDemo).hasClaimed(await signer.getAddress(), address)];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }
// }