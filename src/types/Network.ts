import { NetworkName } from "@/types/NetworkName";

export type Network =
{
        name: NetworkName,
        icon: string,
        id: number,
        hexID: string,
        explorer: string,
        rpcUrl: string,
        faucet: string | null
}