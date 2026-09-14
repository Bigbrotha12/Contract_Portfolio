import { createPublicClient, createWalletClient, custom, defineChain, http, type Chain } from "viem";
import { sepolia } from "viem/chains";

export const ANVIL_CHAIN_ID = 31337;

export const anvil = defineChain({
    id: ANVIL_CHAIN_ID,
    name: "Anvil Local",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: ["http://127.0.0.1:8545"] } },
    testnet: true,
});

const sepoliaRpc =
    "https://ethereum-sepolia-rpc.publicnode.com";

const chains = new Map<number, Chain>([
    [ANVIL_CHAIN_ID, anvil],
    [sepolia.id, { ...sepolia, rpcUrls: { ...sepolia.rpcUrls, default: { http: [sepoliaRpc] } } }],
]);

export function getChain(chainId?: number): Chain {
    return (chainId !== undefined && chains.get(chainId)) || anvil;
}

const publicClients = new Map<number, ReturnType<typeof createPublicClient>>();

export function getPublicClient(chainId?: number) {
    const id = getChain(chainId).id;
    let client = publicClients.get(id);
    if (!client) {
        client = createPublicClient({ chain: getChain(chainId), transport: http() });
        publicClients.set(id, client);
    }
    return client;
}

export interface Eip1193Provider {
    request: (args: {
        method: string;
        params?: readonly unknown[] | object;
    }) => Promise<unknown>;
    on?: (event: string, handler: (...args: never[]) => void) => void;
    removeListener?: (event: string, handler: (...args: never[]) => void) => void;
}

export function getWalletClient(provider: Eip1193Provider, chainId: number, account: `0x${string}`) {
    return createWalletClient({
        account,
        chain: getChain(chainId),
        transport: custom(provider as never),
    });
}