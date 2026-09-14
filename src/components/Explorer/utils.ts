import { formatUnits, isAddress, parseUnits } from "viem";
import type { FunctionInput } from "@/config/contract-specs";

const isBytes32 = (v: string) => /^0x[a-fA-F0-9]{64}$/.test(v);

// Max decimal digits a uint256 can hold (~2^256). Guards against pathological pastes.
const MAX_UINT_DIGITS = 78;

export function parseArg(value: string, input: FunctionInput): unknown {
    const v = value.trim();

    switch (input.type) {
        case "address":
            if (!isAddress(v)) throw new Error(`${input.name}: invalid address`);
            return v as `0x${string}`;
        case "bool":
            if (v !== "true" && v !== "false") throw new Error(`${input.name}: expected true or false`);
            return v === "true";
        case "string":
            // Preserve whitespace exactly as entered.
            return value;
        case "bytes32":
            if (!isBytes32(v)) throw new Error(`${input.name}: invalid bytes32`);
            return v as `0x${string}`;
        case "bytes32[]":
            if (v === "") return [];
            return v.split(",").map((part) => {
                const p = part.trim();
                if (!isBytes32(p)) throw new Error(`${input.name}: invalid bytes32 in list`);
                return p as `0x${string}`;
            });
        case "uint256[]":
            if (v === "") return [];
            return v.split(",").map((part) => {
                const p = part.trim();
                if (!/^\d+$/.test(p)) throw new Error(`${input.name}: invalid uint in list`);
                return BigInt(p);
            });
        default:
            if (input.type.startsWith("uint")) {
                if (!/^\d+(\.\d+)?$/.test(v)) throw new Error(`${input.name}: invalid number`);
                if (v.length > MAX_UINT_DIGITS) throw new Error(`${input.name}: number too large`);
                if (input.units) return parseUnits(v, 18);
                if (v.includes(".")) throw new Error(`${input.name}: expected a whole number`);
                return BigInt(v);
            }
            return v;
    }
}

export function formatResult(value: unknown, resultUnits?: 18): string {
    if (typeof value === "bigint") {
        if (resultUnits) return `${formatUnits(value, 18)} (${value.toString()} wei)`;
        return value.toString();
    }
    if (Array.isArray(value)) return value.map((v) => formatResult(v, resultUnits)).join(", ");
    if (typeof value === "object" && value !== null) {
        return JSON.stringify(value, (_key, v) => (typeof v === "bigint" ? v.toString() : v));
    }
    return String(value);
}

export function errorMessage(error: unknown): string {
    if (!error) return "";
    const short = (error as { shortMessage?: string }).shortMessage;
    if (short) return short;
    return (error as Error).message ?? String(error);
}