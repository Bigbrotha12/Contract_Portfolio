import { NetworkName } from "@/types/NetworkName";

export type AirdropData = Map<NetworkName, Array<{ to: string, amount: string }>>;