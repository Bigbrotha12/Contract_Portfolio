import { NetworkName } from "@/types/NetworkName";
import { TransactionStatus } from "@/types/TransactionStatus";

export type W3Transaction = {
    network: NetworkName,
    status: TransactionStatus
}