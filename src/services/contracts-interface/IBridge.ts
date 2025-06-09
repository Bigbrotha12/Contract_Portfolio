import { NetworkName } from "@/types/NetworkName";
import { W3Transaction } from "@/types/W3Transaction";
import { TransactionError } from "@/types/Error";

export default interface IBridge
{
    BridgeSendTx(destination: number, amount: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    BridgeCompleteTransfer(sendingChain: number, nonce: string, callback: (hash: string, tx: W3Transaction) => void, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null]>;
    BridgeGetPending(name: NetworkName, rpc: string, mnemonic?: string, networkName?: NetworkName): Promise<[TransactionError | null, string | null]>;
}