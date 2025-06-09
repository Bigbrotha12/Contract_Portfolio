import { Contracts, Networks } from "@/app/application/constants";
import { ConnectionData } from "@/types/ConnectionData";
import { W3Transaction } from "@/types/W3Transaction";

export const defaultConnection: ConnectionData = {
    account: '',
    contract: Contracts.get("Empty")!,
    network: Networks.get("Not Connected")!,
    transactions: new Map<string, W3Transaction>()
}