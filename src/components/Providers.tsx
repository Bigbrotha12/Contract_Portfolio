"use client";
import { WalletProvider } from "@/lib/useWallet";

export default function Providers({ children }: { children: React.ReactNode }) {
    return <WalletProvider>{children}</WalletProvider>;
}