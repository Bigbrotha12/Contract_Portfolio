"use client";
import { useState } from "react";
import { ConnectKitButton } from "connectkit";
import { Alert, Chip, Stack, Typography } from "@mui/material";
import { useAccount, useChainId } from "wagmi";
import { contractSpecs } from "@/config/contract-specs";
import { deployments } from "@/config/deployments";
import { ContractPanel } from "./ContractPanel";

export function ExplorerClient() {
    const { isConnected } = useAccount();
    const chainId = useChainId();
    const [selected, setSelected] = useState(0);

    const spec = contractSpecs[selected];
    const chainDeployments = chainId ? deployments[chainId] : undefined;
    const address = chainDeployments?.[spec.key];
    const deployed = !!(chainDeployments && address);

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                    <Typography variant="h4" sx={{ fontFamily: "inherit" }}>
                        Contract Explorer
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Connect a wallet and interact with the portfolio contracts.
                    </Typography>
                </div>
                <ConnectKitButton />
            </div>

            {!isConnected ? (
                <Alert severity="info" sx={{ mb: 2 }}>
                    Connect a wallet to interact with the contracts. For a local Anvil demo, point an{" "}
                    <strong>injected wallet</strong> (e.g. MetaMask) at the RPC{" "}
                    <code>http://127.0.0.1:8545</code> and import an Anvil account key (default account #0:{" "}
                    <code>0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80</code>). Writes require
                    ETH for gas.
                </Alert>
            ) : (
                <Alert severity="success" sx={{ mb: 2 }}>
                    Connected on chain id <strong>{chainId}</strong>. Interactions on local Anvil ({31337}) or Sepolia (
                    {11155111}) use the addresses configured in <code>src/config/deployments.ts</code>.
                </Alert>
            )}

            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
                {contractSpecs.map((c, i) => (
                    <Chip
                        key={c.key}
                        label={`${c.name} (${c.category})`}
                        color={i === selected ? "primary" : "default"}
                        onClick={() => setSelected(i)}
                        clickable
                    />
                ))}
            </Stack>

            {!isConnected ? (
                <Alert severity="info" sx={{ mt: 3 }}>
                    No wallet connected — reads and writes are disabled until you connect.
                </Alert>
            ) : (
                <ContractPanel spec={spec} address={address} deployed={deployed} />
            )}
        </div>
    );
}