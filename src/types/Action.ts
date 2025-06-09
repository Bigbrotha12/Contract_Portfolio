import { W3Transaction } from "@/types/W3Transaction";
import { Network } from "@/types/Network";
import { Contract } from "@/types/Contract";

export type Action = {
    type: "ACCOUNT_CHANGE",
    payload: string
    } | {
    type: "NETWORK_CHANGE",
    payload: Network
    } | {
    type: "CONTRACT_CHANGE",
    payload: Contract
    } | {
    type: "ADD_TRANSACTION",
    payload: Map<string, W3Transaction>
    } | { 
    type: "DISCONNECT_ACCOUNT",
    payload: null | undefined
    } | {
    type: "FALLBACK_WALLET",
    payload: string        
    }