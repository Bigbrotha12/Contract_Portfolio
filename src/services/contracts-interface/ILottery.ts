import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { TransactionError } from "@/types/Error";

export default interface ILottery
{
    FlipperAddFunds(amount: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    FlipperFlipCoin(callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    FlipperWithdrawFunds(amount: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    FlipperCheckFunds(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>;
}