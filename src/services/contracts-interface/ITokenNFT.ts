import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { TransactionError } from "@/types/Error";

export default interface ITokenNFT
{
    NFTMint(message: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    NFTTransfer(recipient: string, tokenId: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    NFTBalance(address?: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>;
    NFTGetOwner(tokenId: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>;
    NFTGetMetadata(tokenId: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, { url: string, message: string } | null]>;
    NFTFetchAll(address?: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, Array<string> | null]>;
}