// import { ContractTransaction, ethers } from "ethers";
// import IWallet from "@/services/wallet-interface/IWallet";
// import { Contract } from "@/types/Contract";
// import { TransactionError } from "@/types/Error";
// import { Network } from "@/types/Network";
// import { NetworkName } from "@/types/NetworkName";
// import { MetaMaskInpageProvider } from "@metamask/providers";
// import { Contracts, Networks } from "@/app/application/constants";
// import { W3Transaction } from "@/types/W3Transaction";
// import { TransactionStatus } from "@/types/TransactionStatus";

// //*TODO: Implement wagmi (https://wagmi.sh/react/api/connectors) for wallet connection

// declare global {
//     interface Window {
//         ethereum: MetaMaskInpageProvider;
//     }
// }

// export default class WalletController implements IWallet {
//     GetGasBalance(mnemonic?: string, network?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         throw new Error("Method not implemented.");
//     }
    
//     /**
//      * Checks whether RPC requests are possible.
//      * @returns true if RPC requests are possible.
//      */
//     ConnectionStatus(): boolean {
//         let status = window.ethereum?.isConnected();
//         if (status === undefined) return false;
//         return status;
//     }

//     /**
//      * Function specified by EIP-1102 for requesting user accounts.
//      * @returns array of a single blockchain account from user or error message.
//      */
//     async RequestConnection(): Promise<[TransactionError | null, string | null]> {
        
//         let web3Provider = ethers.getDefaultProvider();
//         if (web3Provider) {
//             try {
                
//                 let address = "TODO";
//                 return [null, address];
//             } catch (error) {
//                 if (error.code === 4001) {
//                     return [{ code: 10, reason: "Request rejected by user.", stack: error }, null];
//                 }
//                 else {
//                     return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//                 }
//             }
//         }
//         return [{ code: 1, reason: "Web3 provider not available."}, null];
//     }

//     CreateWallet(): [TransactionError | null, {address: string, mnemonic: string} | null] {
//         try {
//             let wallet = ethers.Wallet.createRandom();
//             return [null, { address: wallet.address, mnemonic: wallet.mnemonic.phrase }];
//         } catch (error) {
//             return [{ code: 15, reason: "Unable to generate random wallet." }, null];
//         }
//     }

//     GetWalletAddress(mnemonic: string): [TransactionError | null, string | null] {
//         let wallet = "TODO";
//         if (wallet) {
//             return [null, wallet];
//         } else {
//             return [{code: 16, reason: "Invalid mnemonic phrase."}, null];
//         }
//     }

//     GetWallet(mnemonic: string): [TransactionError | null, string | null] {
//         let wallet = "TODO";
//         if (wallet) {
//             return [null, wallet];
//         } else {
//             return [{code: 16, reason: "Invalid mnemonic phrase."}, null];
//         }
//     }

//     /**
//      * Queries connected RPC provider for the current network.
//      * @returns the currently connected blockchain network or error.
//      */
//     async GetNetwork(): Promise<[TransactionError | null, Network | null]> {
//         let web3Provider = ethers.getDefaultProvider();
//         if (web3Provider) {
//             try {
//                 let id: string = "";
//                 let network: Network | null = null;
//                 Networks.forEach(value => {
//                     if (id === value.hexID) {
//                         network = value;
//                     }
//                 });
//                 return network ? [null, network] : [{ code: 2, reason: "Unknown network."}, null];
//             } catch (error) {
//                 return [{ code: 11, reason: error.reason || "JSON-RPC error."}, null];
//             }
//         }
//         return [{ code: 1, reason: "Web3 provider not available."}, null];
//     }

//     /**
//      * Requests Metamask API to switch to different network. It first checks if new network
//      * is already configured. If not configured, request to add new network configuration.
//      * @param network blockchain network to be switched to.
//      * @returns error if the user rejects request or network switch failed.
//      */
//     async ChangeNetwork(network: Network, mnemonic?: string): Promise<[TransactionError | null]> {
//         // Fallback mode
//         if (mnemonic) { return [null]; }

//         let web3Provider = ethers.getDefaultProvider();
//         if (web3Provider) {
//             try {
//                 // await web3Provider.send(
//                 //     'wallet_switchEthereumChain',
//                 //     [{ chainId: network.hexID }],
//                 // );
//             } catch (switchingError) {
//                 // This error code indicates that the chain has not been added to MetaMask.
//                 if (switchingError.code === 4902) {
//                     try {
//                         // await web3Provider.send(
//                         //     'wallet_addEthereumChain',
//                         //     [
//                         //         {
//                         //             chainId: network.hexID,
//                         //             chainName: network.name,
//                         //             rpcUrls: [network.rpcUrl],
//                         //             // nativeCurrency: {
//                         //             //     name: '',
//                         //             //     symbol: '',
//                         //             //     decimal: 18
//                         //             // }
//                         //         }
//                         //     ],
//                         // );
//                     } catch (addingError) {
//                         // handle "add" error
//                         if (addingError.code === 4001) return [{ code: 10, reason: "Request rejected by user." }];
//                         return [{ code: 11, reason: addingError.reason || "JSON-RPC error." }];
//                     }
//                 }
//             }
//         }
//         return [null];
//     }

//     /**
//      * Subscribes event notification for blockchain transaction lifecycle.
//      * @param transaction transaction to watch for changes.
//      * @param network blockchain network where transaction was submitted.
//      * @param callback callback function handling change events.
//      * @returns error if web3 provider is not available.
//      */
//     async onTransactionStatusChange(
//         transaction: ContractTransaction,
//         network: NetworkName,
//         callback: (hash: string, tx: W3Transaction) => void
//     ): Promise<[TransactionError | null]> {

//         // Set up provider connection
//         let provider = ethers.getDefaultProvider();
//         if (!provider) { return [{ code: 1, reason: "Web3 provider not available." }]; }

//         if (transaction.nonce > 0) {
//             // transaction has been mined.
//             callback("transaction.hash", { network: network, status: TransactionStatus.CONFIRMED });
//         } else {
//             // transaction has not been mined yet.
//             callback("transaction.hash", { network: network, status: TransactionStatus.PENDING });
//             // await transaction.wait();
//             callback("transaction.hash", { network: network, status: TransactionStatus.CONFIRMED });
//         }
//         return [null];
//     }

//     /**
//      * Helper function that provides access to the signer, network, and contract instance.
//      * @param contract smart contract API to be instantiated.
//      * @returns Signer account, network information, and contract instance. Error in case any of these are missing.
//      */
//     // async getWeb3Artifacts(contract: Contract, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, [ethers.Signer, Network, ethers.Contract] | null]> {
//     //     if (networkName === "Not Connected") {
//     //         return [{ code: 5, reason: "No network selected." }, null]
//     //     }
//     //     // Fallback mode
//     //     if (mnemonic && networkName) {
//     //         let network = Networks.get(networkName)!;
//     //         let web3Provider = ethers.getDefaultProvider();
//     //         if (!web3Provider) { return [{ code: 1, reason: "Web3 provider not available." }, null]; }

//     //         let [error, signer] = this.GetWallet(mnemonic);
//     //         if (!signer) { return [error, null]; }

//     //         let contractData = contract.instances.find(instance => network.name === instance.network);
//     //         if (!contractData) { return [{ code: 3, reason: "Contract does not exist on this network." }, null] }

//     //         // let connectedSigner = signer.connect(web3Provider);
//     //         // let instance = new ethers.Contract(contractData.address, contract.abi, connectedSigner);
            
//     //         return [null, [connectedSigner, network, instance]];
//     // //     }

//     //     let web3Provider = new ethers.providers.Web3Provider(window.ethereum as any);
//     //     if (!web3Provider) { return [{ code: 1, reason: "Web3 provider not available." }, null]; }

//     //     let signer = web3Provider.getSigner();
//     //     if (!signer) { return [{ code: 11, reason: "JSON-RPC error." }, null]; }

//     //     let [networkError, network] = await this.GetNetwork();
//     //     if (network === null) { return [networkError, network]; }

//     //     let contractData = contract.instances.find(instance => (network as Network).name === instance.network);
//     //     if (!contractData) { return [{ code: 3, reason: "Contract does not exist on this network." }, null] }
        
//     //     let instance = new ethers.Contract(contractData.address, contract.abi, signer);
//     //     return [null, [signer, network, instance]];
//     // }

//     // async GetGasBalance(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//     //     let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("Token")!, mnemonic, networkName);
//     //     if (web3Artifact === null) { return [web3Error, null]; }

//     //     let [signer,,]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//     //     try {
//     //         let gasBalance = await signer.getBalance();
//     //         return [null, ethers.utils.formatEther(gasBalance)];
//     //     } catch (error) {
//     //         return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//     //     }
//     // }
// }