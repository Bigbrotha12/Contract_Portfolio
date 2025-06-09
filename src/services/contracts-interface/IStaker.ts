import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { TransactionError } from "@/types/Error";

export default interface IStaker
{
    StakeAddFunds(amount: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    StakeWithdrawFunds(amount: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    StakeClaimReward(callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    StakeCheckStake(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>;
    StakeCheckReward(mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>;
}