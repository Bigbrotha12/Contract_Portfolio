import { Network } from "@/types/Network";

export default interface IBridgeHook {
    prepareSendTransaction(destNetwork: Network, amount: string): Promise<void>;
    completeSendTransaction(): Promise<void>;
}