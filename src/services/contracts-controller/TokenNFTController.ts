// import { Contracts } from "@/app/application/constants";
// import ITokenNFT from "@/services/contracts-interface/ITokenNFT";
// import { TransactionError } from "@/types/Error";
// import { Network } from "@/types/Network";
// import { NetworkName } from "@/types/NetworkName";

// export default class TokenNFTController implements ITokenNFT {
   
//     /**
//      * Transaction function. Creates new NFT for user with a given message.
//      * @param message message to be stored in NFT's metadata.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async NFTMint(message: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("NFT")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [signer, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let encodedMessage = ethers.utils.hexlify(ethers.utils.toUtf8Bytes(message));
        
//         try {
//             let tx = await (contract as FamiliarLogic).mint(await signer.getAddress(), encodedMessage);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * Transaction function. Transfer an NFT to another address.
//      * @param recipient address of NFT recipient.
//      * @param tokenId token ID of NFT.
//      * @param callback transaction event handler.
//      * @returns error in case of JSON-RPC issues.
//      */
//     async NFTTransfer(recipient: string, tokenId: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("NFT")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error]; }

//         let [signer, network, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let tx = await (contract as FamiliarLogic).transferFrom(await signer.getAddress(), recipient, tokenId);
//             this.onTransactionStatusChange(tx, network.name, callback);
//             return [null];
//         } catch (error) {
//             if (error.code === 4001) { return [{ code: 10, reason: "Request rejected by user." }]; }
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }];
//         }
//     }

//     /**
//      * View function. Queries contract for number of DEMO NFTs owned by given address.
//      * @param address address to be queried.
//      * @returns number of NFTs owned by address, or error in case of JSON-RPC issues.
//      */
//     async NFTBalance(address: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("NFT")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let nftBalance = await (contract as FamiliarLogic).balanceOf(address);
//             return [null, nftBalance.toString()];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }

//     /**
//      * View function. Shows the address owning the NFTs with the given token ID.
//      * @param tokenId token ID of NFT to be queried.
//      * @returns address of NFT owner, or error in case of JSON-RPC issues.
//      */
//     async NFTGetOwner(tokenId: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("NFT")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             return [null, await (contract as FamiliarLogic).ownerOf(tokenId)];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }

//     /**
//      * View function. Retrieves the message saved in NFT's metadata.
//      * @param tokenId token ID of NFT being queried.
//      * @returns object with image URI and message string, or error in case of RPC-JSON issues.
//      */
//     async NFTGetMetadata(tokenId: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, { url: string, message: string } | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("NFT")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;

//         try {
//             let url = await (contract as FamiliarLogic).tokenURI(tokenId);
//             let message = await (contract as FamiliarLogic).getTokenBlueprint(tokenId);
//             return [null, { url, message }];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }

//     /**
//      * View function. Returns all NFTs still owned by given address. Defaults to currently connected account.
//      * Note: Due to RPC limitation, only tracks NFTs received in the last 2000 blockchain blocks.
//      * @param address [option] address to fetch owned NFTs.
//      * @returns array of token IDs for NFTs currently owned by address, or error in case of JSON-RPC issues.
//      */
//     async NFTFetchAll(address?: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, Array<string> | null]> {
//         let [web3Error, web3Artifact] = await this.getWeb3Artifacts(Contracts.get("NFT")!, mnemonic, networkName);
//         if (web3Artifact === null) { return [web3Error, null]; }

//         let [signer,, contract]: [ethers.Signer, Network, ethers.Contract] = web3Artifact;
//         let userAddress: string = address || await signer.getAddress();

//         try {
//             let currentBlock: number | undefined = await signer.provider?.getBlockNumber();
//             if (!currentBlock) { return [{ code: 4, reason: "Failed to fetch block number." }, null]; }
               
//             let filterReceipt: ethers.EventFilter = contract.filters.Transfer(null, userAddress);
//             let eventReceipt: ethers.Event[] = await contract.queryFilter(filterReceipt, currentBlock - 2000);
//             let tokensOwned: Array<string> = [];

//             // Check all received tokens.
//             eventReceipt.forEach(async receiptEvent => {
//                 let id = receiptEvent.args?.[2];
//                 let [, nftOwner] = await this.NFTGetOwner(id.toString());
//                 if (nftOwner === null) { return; }
//                 if (nftOwner === userAddress) {
//                     tokensOwned.push(id.toString());
//                 }
//             });
//             return [null, tokensOwned];
//         } catch (error) {
//             return [{ code: 11, reason: error.reason || "JSON-RPC error.", stack: error }, null];
//         }
//     }
// }