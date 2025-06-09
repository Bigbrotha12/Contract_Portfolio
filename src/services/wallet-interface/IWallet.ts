import { TransactionError } from "@/types/Error";
import { Network } from "@/types/Network";
import { NetworkName } from "@/types/NetworkName";

export default interface IWallet
{
    ConnectionStatus(): boolean;                 
    RequestConnection(): Promise<[TransactionError | null, string | null]>;
    CreateWallet(): [TransactionError | null, {address: string, mnemonic: string} | null];
    GetWalletAddress(mnemonic: string): [TransactionError | null, string | null];
    GetNetwork(): Promise<[TransactionError | null, Network | null]>;
    ChangeNetwork(network: Network, mnemonic?: string): Promise<[TransactionError | null]>;
    GetGasBalance(mnemonic?: string, network?: NetworkName): Promise<[TransactionError | null, string | null]>;
}