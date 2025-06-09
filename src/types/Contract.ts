import { ABIItem } from "@/types/ABIItem";
import { ContractName } from "@/types/ContractName";
import { NetworkName } from "@/types/NetworkName";

export type Contract = 
{
        name: ContractName,
        instances: Array<{
                network: NetworkName,
                address: string
        }>,
        abi: Array<ABIItem>
}