import { http, createConfig } from "wagmi";
import { injected } from "wagmi/connectors";
import { defineChain } from "viem";
import { sepolia } from "wagmi/chains";

const anvil = defineChain({
    id: 31337,
    name: "Anvil Local",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
    testnet: true,
});

// Lean config: only the injected (browser wallet) connector is registered.
// ConnectKit's built-in demo wallet is available for local development with Anvil.
export const config = createConfig({
    chains: [anvil, sepolia],
    connectors: [injected()],
    transports: {
        [anvil.id]: http("http://127.0.0.1:8545"),
        [sepolia.id]: http(),
    },
    ssr: true,
});