"use client";
import { useState } from "react";
import type { Abi } from "viem";
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from "wagmi";
import { Alert, Button, TextField, Typography } from "@mui/material";
import type { ContractSpec, FunctionSpec } from "@/config/contract-specs";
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
    const [values, setValues] = useState<Record<string, string>>({});
    const [args, setArgs] = useState<unknown[] | null>(null);
    const [inputError, setInputError] = useState<string | null>(null);

    const { data, isFetching, isError, error, refetch } = useReadContract({
        address,
        abi: spec.readAbi as Abi,
        functionName: fn.name as never,
        args: args as never,
        query: { enabled: args !== null },
    });

    function run() {
        setInputError(null);
        try {
            setArgs(fn.inputs.map((input) => parseArg(values[input.name] ?? "", input)));
            // Re-running with unchanged inputs still refetches (e.g. to refresh
            // state after a write transaction).
            refetch();
        } catch (e) {
            setInputError((e as Error).message);
            setArgs(null);
        }
    }

    return (
        <div className="border-b border-gray-200 py-3">
            <div className="flex flex-wrap items-center gap-2">
                <Typography sx={{ fontWeight: 600, minWidth: 160 }}>{fn.name}</Typography>
                <InputFields inputs={fn.inputs} values={values} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
                <Button variant="outlined" size="small" onClick={run} disabled={isFetching}>
                    {isFetching ? "..." : "Run"}
                </Button>
            </div>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {fn.description}
            </Typography>
            {isError && (
                <Alert severity="error" sx={{ mt: 1 }}>
                    {errorMessage(error)}
                </Alert>
            )}
            {inputError && (
                <Alert severity="warning" sx={{ mt: 1 }}>
                    {inputError}
                </Alert>
            )}
            {data !== undefined && args !== null && (
                <Alert severity="success" sx={{ mt: 1 }}>
                    <strong>Result:</strong> {formatResult(data, fn.resultUnits)}
                </Alert>
            )}
        </div>
    );
}

export function WriteCall({ spec, fn, address }: { spec: ContractSpec; fn: FunctionSpec; address: `0x${string}` }) {
    const [values, setValues] = useState<Record<string, string>>({});
    const [inputError, setInputError] = useState<string | null>(null);

    const { writeContract, data: hash, isPending: isWritePending, error: writeError } = useWriteContract();
    const { status, isSuccess, isError, error: receiptError } = useWaitForTransactionReceipt({
        hash,
        query: { enabled: !!hash },
    });

    function send() {
        setInputError(null);
        try {
            const args = fn.inputs.map((input) => parseArg(values[input.name] ?? "", input));
            writeContract({
                address,
                abi: spec.writeAbi as Abi,
                functionName: fn.name,
                args,
            } as never);
        } catch (e) {
            setInputError((e as Error).message);
        }
    }

    const pending = isWritePending || (hash && status === "pending");
    const writeFailed = !!writeError;
    const errorMessageText = errorMessage(writeError ?? receiptError);

    return (
        <div className="border-b border-gray-200 py-3">
            <div className="flex flex-wrap items-center gap-2">
                <Typography sx={{ fontWeight: 600, minWidth: 160 }}>{fn.name}</Typography>
                <InputFields inputs={fn.inputs} values={values} onChange={(n, v) => setValues((s) => ({ ...s, [n]: v }))} />
                <Button variant="contained" size="small" onClick={send} disabled={pending}>
                    {pending ? "Sending..." : "Send"}
                </Button>
            </div>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {fn.description}
            </Typography>
            {isWritePending && (
                <Alert severity="info" sx={{ mt: 1 }}>
                    Awaiting wallet confirmation...
                </Alert>
            )}
            {hash && status === "pending" && (
                <Alert severity="info" sx={{ mt: 1 }}>
                    Transaction pending: {hash}
                </Alert>
            )}
            {isSuccess && (
                <Alert severity="success" sx={{ mt: 1 }}>
                    Transaction confirmed: {hash}
                </Alert>
            )}
            {(writeFailed || isError) && (
                <Alert severity="error" sx={{ mt: 1 }}>
                    {errorMessageText}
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