import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { TransactionError } from "@/types/Error";

export default interface IController
{
    GetTokens(callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>
    GetTokenBalance(address?: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>
}