"use client";
import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, Menu, MenuItem, Stack, Typography } from "@mui/material";
import { contractSpecs } from "@/config/contract-specs";
import { deployments } from "@/config/deployments";
import { ANVIL_CHAIN_ID } from "@/lib/chain";
import { useWallet, type DiscoveredWallet } from "@/lib/useWallet";
import { ContractPanel } from "./ContractPanel";
import { errorMessage } from "./utils";

const ANVIL_CHAIN_ID_STRING = "0x7a69";

const shortAddress = (address: `0x${string}`) => `${address.slice(0, 6)}…${address.slice(-4)}`;

function ConnectButton() {
    const { wallets, isConnected, address, connect, disconnect } = useWallet();
    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [connectError, setConnectError] = useState<string | null>(null);

    if (isConnected && address) {
        return (
            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Typography variant="body2" sx={{ fontFamily: "monospace" }}>
                    {shortAddress(address)}
                </Typography>
                <Button variant="outlined" size="small" onClick={disconnect}>
                    Disconnect
                </Button>
            </Stack>
        );
    }

    const pickWallet = (wallet: DiscoveredWallet) => {
        setAnchorEl(null);
        setConnectError(null);
        connect(wallet.provider).catch((e) => setConnectError(errorMessage(e)));
    };

    return (
        <>
            <Button
                variant="contained"
                disabled={wallets.length === 0}
                onClick={(e) => (wallets.length <= 1 ? pickWallet(wallets[0]) : setAnchorEl(e.currentTarget))}
            >
                {wallets.length === 0
                    ? "No Wallet Detected"
                    : wallets.length === 1
                      ? `Connect ${wallets[0].name}`
                      : "Connect Wallet"}
            </Button>
            <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}>
                {wallets.map((wallet) => (
                    <MenuItem key={wallet.uuid} onClick={() => pickWallet(wallet)}>
                        {wallet.icon && (
                            <Box
                                component="img"
                                src={wallet.icon}
                                alt=""
                                sx={{ width: 20, height: 20, mr: 1 }}
                            />
                        )}
                        {wallet.name}
                    </MenuItem>
                ))}
            </Menu>
            {connectError && (
                <Alert severity="error" sx={{ mt: 1 }}>
                    Failed to connect: {connectError}
                </Alert>
            )}
        </>
    );
}

export function ExplorerClient() {
    const { isConnected, chainId, wallets, switchToAnvil } = useWallet();
    const hasWallet = wallets.length > 0;
    const [selected, setSelected] = useState(0);
    const [anvilUp, setAnvilUp] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        const probe = async () => {
            try {
                const res = await fetch("http://127.0.0.1:8545", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
                    signal: AbortSignal.timeout(3000),
                });
                const data = await res.json();
                if (!cancelled) setAnvilUp(data.result === ANVIL_CHAIN_ID_STRING);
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
    const currentChainDeployments = isConnected ? deployments[chainId] : deployments[ANVIL_CHAIN_ID];
    const address = currentChainDeployments?.[spec.key];
    const deployed = !!(currentChainDeployments && address);
    const noDeploymentsHere = isConnected && chainId !== undefined && !deployments[chainId];

    return (
        <div className="min-h-screen bg-gray-100 p-8">
            <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
                <div>
                    <Typography variant="h4" sx={{ fontFamily: "inherit" }}>
                        Contract Explorer
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Browse every contract function. Read calls work without a wallet; connect a wallet to send
                        write transactions.
                    </Typography>
                </div>
                <ConnectButton />
            </div>

            {!isConnected ? (
                <Alert severity="info" sx={{ mb: 2 }}>
                    Read calls below run against your local Anvil node. To send write transactions, point an{" "}
                    <strong>injected wallet</strong> (e.g. MetaMask) at the RPC{" "}
                    <code>http://127.0.0.1:8545</code> and import one of Anvil&apos;s default account keys (see the{" "}
                    <code>anvil</code> startup output). Writes require ETH for gas.
                </Alert>
            ) : (
                <Alert severity="success" sx={{ mb: 2 }}>
                    Connected on chain id <strong>{chainId}</strong>. Interactions on local Anvil ({ANVIL_CHAIN_ID}) or
                    Sepolia use the addresses configured in <code>src/config/deployments.ts</code>.
                </Alert>
            )}

            {!isConnected && !hasWallet ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    No browser wallet detected. Install an injected wallet such as MetaMask (or another EIP-6963 /
                    browser wallet) in a normal (not private/incognito) browser window, then reload this page.
                </Alert>
            ) : null}

            {!anvilUp ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    Anvil RPC is not reachable at <code>http://127.0.0.1:8545</code>. Start a local chain with{" "}
                    <code>anvil</code> for reads and writes to work.
                </Alert>
            ) : null}

            {noDeploymentsHere ? (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    No contracts are deployed on chain <strong>{chainId}</strong>.{" "}
                    <Button
                        sx={{ ml: 1 }}
                        size="small"
                        onClick={() => {
                            setActionError(null);
                            switchToAnvil().catch((e) => setActionError(errorMessage(e)));
                        }}
                    >
                        Switch to Anvil ({ANVIL_CHAIN_ID})
                    </Button>
                </Alert>
            ) : null}

            {actionError && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {actionError}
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

            <ContractPanel spec={spec} address={address} deployed={deployed} />
        </div>
    );
}