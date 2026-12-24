import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { type Address, createWalletClient, custom, type EIP1193Provider, getAddress, numberToHex, type WalletClient } from "viem";
import { getNetwork } from "./chain";
import { load, save } from "./storage";

export interface DiscoveredWallet {
  id: string;
  name: string;
  icon?: string;
  provider: EIP1193Provider;
}

interface WalletContextValue {
  wallets: DiscoveredWallet[];
  account?: Address;
  chainId?: number;
  connect: (wallet: DiscoveredWallet) => Promise<void>;
  disconnect: () => void;
  /** Switches the wallet to a chain, adding it if needed, and returns a client for it. */
  clientFor: (chainId: number) => Promise<WalletClient>;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
}

const STORAGE_KEY = "wallet";
const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<DiscoveredWallet[]>([]);
  const [active, setActive] = useState<DiscoveredWallet>();
  const [account, setAccount] = useState<Address>();
  const [chainId, setChainId] = useState<number>();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const add = (wallet: DiscoveredWallet) =>
      setWallets((list) => (list.some((w) => w.id === wallet.id) ? list : [...list, wallet]));
    const onAnnounce = (event: Event) => {
      const { info, provider } = (event as CustomEvent).detail ?? {};
      if (provider && info) add({ id: info.rdns, name: info.name, icon: info.icon, provider });
    };
    window.addEventListener("eip6963:announceProvider", onAnnounce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    // Older wallets only set window.ethereum. Offer it when nothing was announced.
    const timer = setTimeout(() => {
      const provider = (window as { ethereum?: EIP1193Provider }).ethereum;
      if (provider) setWallets((list) => (list.length ? list : [{ id: "injected", name: "Browser wallet", provider }]));
    }, 400);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("eip6963:announceProvider", onAnnounce);
    };
  }, []);

  const activate = useCallback(async (wallet: DiscoveredWallet, accounts: readonly Address[]) => {
    if (!accounts[0]) return;
    const id = await wallet.provider.request({ method: "eth_chainId" });
    setActive(wallet);
    setAccount(getAddress(accounts[0]));
    setChainId(Number(id));
    save(STORAGE_KEY, wallet.id);
  }, []);

  useEffect(() => {
    const remembered = !active && wallets.find((w) => w.id === load(STORAGE_KEY));
    if (!remembered) return;
    remembered.provider
      .request({ method: "eth_accounts" })
      .then((accounts) => activate(remembered, accounts))
      .catch(() => {});
  }, [wallets, active, activate]);

  const disconnect = useCallback(() => {
    save(STORAGE_KEY, undefined);
    setActive(undefined);
    setAccount(undefined);
    setChainId(undefined);
  }, []);

  useEffect(() => {
    if (!active) return;
    const onAccounts = (accounts: readonly Address[]) =>
      accounts[0] ? setAccount(getAddress(accounts[0])) : disconnect();
    const onChain = (id: string) => setChainId(Number(id));
    active.provider.on("accountsChanged", onAccounts as never);
    active.provider.on("chainChanged", onChain);
    return () => {
      active.provider.removeListener("accountsChanged", onAccounts as never);
      active.provider.removeListener("chainChanged", onChain);
    };
  }, [active, disconnect]);

  const value = useMemo<WalletContextValue>(
    () => ({
      wallets, account, chainId, disconnect, menuOpen, setMenuOpen,
      connect: async (wallet) => {
        await activate(wallet, await wallet.provider.request({ method: "eth_requestAccounts" }));
        setMenuOpen(false);
      },
      clientFor: async (id) => {
        if (!active || !account) throw new Error("Connect a wallet first");
        const { chain, rpc } = getNetwork(id);
        const { provider } = active;
        if (Number(await provider.request({ method: "eth_chainId" })) !== id) {
          const hexId = numberToHex(id);
          try {
            await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: hexId }] });
          } catch (error) {
            const { code, data } = error as { code?: number; data?: { originalError?: { code?: number } } };
            if (code !== 4902 && data?.originalError?.code !== 4902) throw error;
            await provider.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: hexId,
                  chainName: chain.name,
                  nativeCurrency: chain.nativeCurrency,
                  rpcUrls: [rpc],
                  ...(chain.blockExplorers && { blockExplorerUrls: [chain.blockExplorers.default.url] }),
                },
              ],
            });
          }
          setChainId(id);
        }
        return createWalletClient({ account, chain, transport: custom(provider) });
      },
    }),
    [wallets, account, chainId, disconnect, menuOpen, active, activate],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext);
  if (!value) throw new Error("WalletProvider is missing");
  return value;
}
