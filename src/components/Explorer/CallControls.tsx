"use client";
import { useState } from "react";
import type { Abi } from "viem";
import { Alert, Button, TextField, Typography } from "@mui/material";
import type { ContractSpec, FunctionSpec } from "@/config/contract-specs";
import { getChain, getPublicClient, getWalletClient } from "@/lib/chain";
import { useWallet } from "@/lib/useWallet";
import { errorMessage, formatResult, parseArg } from "./utils";

function InputFields({
    inputs,
    values,
    onChange,
}: {
    inputs: FunctionSpec["inputs"];
    values: Record<string, string>;
    onChange: (name: string, value: string) => void;
}) {
    return (
        <div className="flex flex-wrap gap-2">
            {inputs.map((input) => (
                <TextField
                    key={input.name}
                    size="small"
                    label={input.name}
                    placeholder={input.placeholder ?? input.type}
                    value={values[input.name] ?? ""}
                    onChange={(e) => onChange(input.name, e.target.value)}
                />
            ))}
        </div>
    );
}

export function ReadCall({ spec, fn, address }: { spec: ContractSpec; fn: FunctionSpec; address: `0x${string}` }) {
    const { chainId } = useWallet();
    const [values, setValues] = useState<Record<string, string>>({});
    const [inputError, setInputError] = useState<string | null>(null);
    const [result, setResult] = useState<unknown>(undefined);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function run() {
        setInputError(null);
        setError(null);
        let args: unknown[];
        try {
            args = fn.inputs.map((input) => parseArg(values[input.name] ?? "", input));
        } catch (e) {
            setInputError((e as Error).message);
            return;
        }
        setLoading(true);
        try {
            const client = getPublicClient(chainId);
            const data = await client.readContract({
                address,
                abi: spec.readAbi as Abi,
                functionName: fn.name,
                args,
            } as never);
            setResult(data);
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="border-b border-gray-200 py-3">
            <div className="flex flex-wrap items-center gap-2">
                <Typography sx={{ fontWeight: 600, minWidth: 160 }}>{fn.name}</Typography>
                <InputFields inputs={fn.inputs} values={values} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
                <Button variant="outlined" size="small" onClick={run} disabled={loading}>
                    {loading ? "..." : "Run"}
                </Button>
            </div>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {fn.description}
            </Typography>
            {error && (
                <Alert severity="error" sx={{ mt: 1 }}>
                    {error}
                </Alert>
            )}
            {inputError && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                    {inputError}
                </Alert>
            )}
            {result !== undefined && (
                <Alert severity="success" sx={{ mt: 1 }}>
                    <strong>Result:</strong> {formatResult(result, fn.resultUnits)}
                </Alert>
            )}
        </div>
    );
}

export function WriteCall({ spec, fn, address }: { spec: ContractSpec; fn: FunctionSpec; address: `0x${string}` }) {
    const { isConnected, address: account, chainId, provider } = useWallet();
    const [values, setValues] = useState<Record<string, string>>({});
    const [inputError, setInputError] = useState<string | null>(null);
    const [hash, setHash] = useState<`0x${string}` | undefined>(undefined);
    const [txStatus, setTxStatus] = useState<"pending" | "confirmed" | "failed">();
    const [txError, setTxError] = useState<string | null>(null);

    async function send() {
        setInputError(null);
        setTxError(null);
        setHash(undefined);
        setTxStatus(undefined);
        if (!provider || !account) return;
        let args: unknown[];
        try {
            args = fn.inputs.map((input) => parseArg(values[input.name] ?? "", input));
        } catch (e) {
            setInputError((e as Error).message);
            return;
        }
        setTxStatus("pending");
        try {
            const wallet = getWalletClient(provider, chainId, account);
            const txHash = await wallet.writeContract({
                address,
                abi: spec.writeAbi as Abi,
                functionName: fn.name,
                args,
            } as never);
            setHash(txHash);
            const publicClient = getPublicClient(chainId);
            const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
            if (receipt.status === "reverted") {
                setTxStatus("failed");
                setTxError("Transaction reverted on-chain");
            } else {
                setTxStatus("confirmed");
            }
        } catch (e) {
            setTxStatus("failed");
            setTxError(errorMessage(e));
        }
    }

    return (
        <div className="border-b border-gray-200 py-3">
            <div className="flex flex-wrap items-center gap-2">
                <Typography sx={{ fontWeight: 600, minWidth: 160 }}>{fn.name}</Typography>
                <InputFields inputs={fn.inputs} values={values} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
                <Button variant="contained" size="small" onClick={send} disabled={txStatus === "pending" || !isConnected}>
                    {txStatus === "pending" ? "Sending..." : "Send"}
                </Button>
            </div>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {fn.description}
            </Typography>
            {!isConnected && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
                    Connect a wallet to send this transaction.
                </Typography>
            )}
            {txStatus === "pending" && !hash && (
                <Alert severity="info" sx={{ mt: 1 }}>
                    Awaiting wallet confirmation...
                </Alert>
            )}
            {hash && txStatus === "pending" && (
                <Alert severity="info" sx={{ mt: 1 }}>
                    Transaction pending on {getChain(chainId).name}: {hash}
                </Alert>
            )}
            {txStatus === "confirmed" && (
                <Alert severity="success" sx={{ mt: 1 }}>
                    Transaction confirmed: {hash}
                </Alert>
            )}
            {txStatus === "failed" && txError && (
                <Alert severity="error" sx={{ mt: 1 }}>
                    {txError}
                </Alert>
            )}
            {inputError && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                    {inputError}
                </Alert>
            )}
        </div>
    );
}