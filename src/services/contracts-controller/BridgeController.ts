// import IBridge from "@/services/contracts-interface/IBridge";
// import { TransactionError } from "@/types/Error";
// import { NetworkName } from "@/types/NetworkName";
// import { W3Transaction } from "@/types/W3Transaction";

// export default class BridgeController implements IBridge {
    
//     /**
//      * Transaction function. Initiates token transfer between supported blockchains.
//      * @param destination chain ID of destination network.
//      * @param amount amount of tokens to transfer.
//      * @param callback transaction event handler.
//      * @returns error if user rejects transaction or JSON-RPC issues.
//      */
//     async BridgeSendTx(
//         destination: number, 
//         amount: string, 
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Bridge")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [signer, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let parsedAmount = ethers.utils.parseEther(amount);

//         try {
//             let tx = await (contract as IBC_Bridge).dataSend(await signer.getAddress(), parsedAmount, destination);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Transaction function. Completes token transfer transaction on the current chain.
//      * @param sendingChain chain ID of source blockchain network.
//      * @param nonce transaction number to be executed.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async BridgeCompleteTransfer(
//         sendingChain: number, 
//         nonce: string, 
//         callback: (hash: string, tx: W3Transaction
//     ) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Bridge")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [signer, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let [signError, result] = await this.BridgeGetSignature(nonce, sendingChain);
//         if (result === null) { return [signError]; }

//         try {
//             let tx = await (contract as IBC_Bridge).dataReceive(await signer.getAddress(), sendingChain, result.amount, result.signature);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Relay server API. Request verification signature from relay server to complete bridging transaction.
//      * @param nonce pending transaction number for which to obtain verification signature.
//      * @param sender chain ID of source blockchain network.
//      * @returns object specifying transfer amount and verification signature, or error in case of invalid transaction or network issues.
//      */
//     async BridgeGetSignature(
//         nonce: string, 
//         sender: number, 
//         mnemonic?: string, 
//         networkName?: NetworkName
//     ): Promise<[TransactionError| null, { amount: string, signature: string } | null]> {

//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Bridge")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [signer, ,]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
        
//         let queryParameters = `?receiver=${await signer.getAddress()}&nonce=${nonce}&chainId=${sender}`;
//         let endpoint = 'https://jddcrywwa0.execute-api.us-east-1.amazonaws.com/demo';
        
//         try {
//             let { amount, signature } = await (await fetch(endpoint + queryParameters)).json();
//             return signature && amount ? [null, { amount, signature }] : [{ code: 20, reason: "Could not obtain signature from relay server."}, null];
//         } catch (error) {
//             return [{ code: 12, reason: "Network error.", stack: error }, null];
//         }
//     }

//     /**
//      * View function. Checks if there are pending bridge transactions to complete on this network.
//      * @param name network name of source blockchain.
//      * @param rpc JSON-RPC endpoint of source network.
//      * @returns true if there are bridge transactions to complete on this network. Error on JSON-RPC issues.
//      */
//     async BridgeGetPending(
//         name: NetworkName, 
//         rpc: string, 
//         mnemonic?: string, 
//         networkName?: NetworkName
//     ): Promise<[TransactionError | null, string | null]> {
        
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Bridge")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }
        
//         let [signer, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
        
//         let sourceProvider: ethers.providers.Provider | undefined = new ethers.providers.JsonRpcProvider(rpc);
//         let sourceContractInfo: {network: NetworkName, address: string} | undefined = Contracts.get("Bridge")!.instances.find((inst) => inst.network === name);
//         if (!sourceContractInfo) { return [{ code: 3, reason: "Contract does not exist on this network." }, null]; }
//         let sourceContract: ethers.Contract = new ethers.Contract(sourceContractInfo.address, Contracts.get("Bridge")!.abi, sourceProvider) as IBC_Bridge;
        
//         try {
//             let userAddress = await signer.getAddress();
//             let destinationContract = contract as IBC_Bridge;
//             let destinationNonce: ethers.BigNumber = await destinationContract.nonce(userAddress, Networks.get(name)!.id, network.id);
//             let sourceNonce: ethers.BigNumber = await sourceContract.nonce(userAddress, Networks.get(name)!.id, network.id);

//             // Transaction pending on source network
//             return destinationNonce.lt(sourceNonce) ? [null, destinationNonce.toString()] : [null, null];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }
// }