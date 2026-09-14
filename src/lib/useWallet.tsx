"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ANVIL_CHAIN_ID, type Eip1193Provider } from "@/lib/chain";

export interface DiscoveredWallet {
    uuid: string;
    name: string;
    icon: string;
    rdns: string;
    provider: Eip1193Provider;
}

interface WalletState {
    /** Wallets detected in the page: EIP-6963 announced providers + legacy window.ethereum fallback. */
    wallets: DiscoveredWallet[];
    provider?: Eip1193Provider;
    address?: `0x${string}`;
    chainId?: number;
    isConnected: boolean;
    connect: (provider: Eip1193Provider) => Promise<void>;
    switchToAnvil: () => Promise<void>;
    disconnect: () => void;
}

const WalletContext = createContext<WalletState>({
    wallets: [],
    isConnected: false,
    connect: async () => {},
    switchToAnvil: async () => {},
    disconnect: () => {},
});

interface Eip6963AnnounceProviderEvent extends Event {
    detail: {
        info: { uuid: string; name: string; icon: string; rdns: string };
        provider: Eip1193Provider;
    };
}

function parseChainId(hex: unknown): number | undefined {
    if (typeof hex === "number") return hex;
    if (typeof hex !== "string" || hex.trim() === "") return undefined;
    const parsed = parseInt(hex, 16);
    return Number.isNaN(parsed) ? undefined : parsed;
}

function legacyWalletName(provider: unknown): string {
    const p = provider as { isMetaMask?: boolean; isRabby?: boolean; isCoinbaseWallet?: boolean };
    if (p.isMetaMask) return "MetaMask (legacy)";
    if (p.isRabby) return "Rabby (legacy)";
    if (p.isCoinbaseWallet) return "Coinbase Wallet";
    return "Browser Wallet";
}

export function WalletProvider({ children }: { children: ReactNode }) {
    const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
    const [provider, setProvider] = useState<Eip1193Provider | undefined>();
    const [address, setAddress] = useState<`0x${string}` | undefined>();
    const [chainId, setChainId] = useState<number | undefined>(ANVIL_CHAIN_ID);

    const addWallet = useCallback((wallet: DiscoveredWallet) => {
        setWallets((prev) =>
            prev.some(
                (w) =>
                    w.provider === wallet.provider ||
                    w.uuid === wallet.uuid ||
                    (wallet.rdns !== "" && w.rdns === wallet.rdns)
            )
                ? prev
                : [...prev, wallet]
        );
    }, []);

    useEffect(() => {
        const onAnnounce = (event: Event) => {
            const { info, provider: p } = (event as Eip6963AnnounceProviderEvent).detail;
            if (!p) return;
            addWallet({ uuid: info.uuid, name: info.name, icon: info.icon, rdns: info.rdns, provider: p });
        };
        window.addEventListener("eip6963:announceProvider", onAnnounce);
        window.dispatchEvent(new Event("eip6963:requestProvider"));

        const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
        if (eth) {
            addWallet({
                uuid: "legacy-window-ethereum",
                name: legacyWalletName(eth),
                icon: "",
                rdns: "window.ethereum",
                provider: eth,
            });
        }
        return () => window.removeEventListener("eip6963:announceProvider", onAnnounce);
    }, [addWallet]);

    useEffect(() => {
        if (!provider) return;
        const onAccounts = (accounts: unknown) => {
            const list = Array.isArray(accounts) ? (accounts as string[]) : [];
            setAddress(list[0] as `0x${string}` | undefined);
        };
        const onChain = (hex: unknown) => setChainId(parseChainId(hex));
        provider.on?.("accountsChanged", onAccounts as never);
        provider.on?.("chainChanged", onChain as never);
        return () => {
            provider.removeListener?.("accountsChanged", onAccounts as never);
            provider.removeListener?.("chainChanged", onChain as never);
        };
    }, [provider]);

    const connect = useCallback(async (target: Eip1193Provider) => {
        const accounts = (await target.request({
            method: "eth_requestAccounts",
            params: [],
        })) as string[];
        setProvider(target);
        setAddress(accounts[0] as `0x${string}`);
        const id = await target.request({ method: "eth_chainId", params: [] });
        setChainId(parseChainId(id));
    }, []);

    const switchToAnvil = useCallback(async () => {
        if (!provider) return;
        const params = {
            chainId: "0x7a69" /* 31337 */,
            chainName: "Anvil Local",
            rpcUrls: ["http://127.0.0.1:8545"],
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
        };
        try {
            await provider.request({
                method: "wallet_switchEthereumChain",
                params: [{ chainId: params.chainId }],
            });
        } catch (e) {
            const err = e as { code?: number };
            if (err.code === 4902) {
                await provider.request({ method: "wallet_addEthereumChain", params: [params] });
            } else {
                throw e;
            }
        }
        const id = await provider.request({ method: "eth_chainId", params: [] });
        setChainId(parseChainId(id));
    }, [provider]);

    const disconnect = useCallback(() => {
        setProvider(undefined);
        setAddress(undefined);
        setChainId(ANVIL_CHAIN_ID);
    }, []);

    return (
        <WalletContext.Provider
            value={{
                wallets,
                provider,
                address,
                chainId,
                isConnected: !!address,
                connect,
                switchToAnvil,
                disconnect,
            }}
        >
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    return useContext(WalletContext);
}