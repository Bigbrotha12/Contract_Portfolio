import { Contract } from "@/types/Contract";
import { Network } from "@/types/Network";
import { W3Transaction } from "@/types/W3Transaction";

export type ConnectionData =
{
        account: string,
        network: Network,
        contract: Contract,
        transactions: Map<string, W3Transaction>,
        walletMnemonics?: string
}