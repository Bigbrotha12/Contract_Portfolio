"use client";
import { useEffect, useState } from "react";
import { ConnectKitButton } from "connectkit";
import { Alert, Button, Chip, Stack, Typography } from "@mui/material";
import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { contractSpecs } from "@/config/contract-specs";
import { deployments } from "@/config/deployments";
import { ContractPanel } from "./ContractPanel";

const ANVIL_CHAIN_ID = 31337;

export function ExplorerClient() {
    const { isConnected } = useAccount();
    const chainId = useChainId();
    const { switchChain } = useSwitchChain();
    const [selected, setSelected] = useState(0);
    const [hasWallet, setHasWallet] = useState(false);
    const [anvilUp, setAnvilUp] = useState(false);

    useEffect(() => {
        const check = () =>
            setHasWallet(!!(window as unknown as { ethereum?: unknown }).ethereum);
        check();
        const interval = setInterval(check, 1000);
        const stop = setTimeout(() => clearInterval(interval), 15000);
        return () => {
            clearInterval(interval);
            clearTimeout(stop);
        };
    }, []);

    useEffect(() => {
        let cancelled = false;
        const probe = async () => {
            try {
                const res = await fetch("http://127.0.0.1:8545", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
                });
                const data = await res.json();
                if (!cancelled) setAnvilUp(data.result === "0x7a69");
            } catch {
                if (!cancelled) setAnvilUp(false);
            }
        };
        probe();
        const interval = setInterval(probe, 5000);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, []);

    const spec = contractSpecs[selected];
    const chainDeployments = chainId ? deployments[chainId] : undefined;
    const address = chainDeployments?.[spec.key];
    const deployed = !!(chainDeployments && address);
    const noDeploymentsHere = isConnected && chainId !== null && !chainDeployments;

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

            {!isConnected && !hasWallet ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    No browser wallet detected. Install an injected wallet such as MetaMask in a normal (not
                    private/incognito) browser window, then reload this page.
                </Alert>
            ) : null}

            {!isConnected && !anvilUp ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    Anvil RPC is not reachable at <code>http://127.0.0.1:8545</code>. Start a local chain with{" "}
                    <code>anvil</code> before connecting — your wallet will be asked to add the Anvil network on
                    connect, and the switch (and every call) fails if the node is down.
                </Alert>
            ) : null}

            {noDeploymentsHere ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    No contracts are deployed on chain <strong>{chainId}</strong>.{" "}
                    <Button
                        sx={{ ml: 1 }}
                        size="small"
                        onClick={() =>
                            switchChain({
                                chainId: ANVIL_CHAIN_ID,
                                addEthereumChainParameter: {
                                    chainName: "Anvil Local",
                                    rpcUrls: ["http://127.0.0.1:8545"],
                                    blockExplorerUrls: [],
                                    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
                                },
                            })
                        }
                    >
                        Switch to Anvil ({ANVIL_CHAIN_ID})
                    </Button>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                        Your wallet will be asked to add the Anvil network (RPC{" "}
                        <code>http://127.0.0.1:8545</code>). Anvil must be running locally for calls to work.
                    </Typography>
                </Alert>
            ) : null}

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