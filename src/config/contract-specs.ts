import {
    airdropClaimAbi,
    coinFlipperAbi,
    demoTokenAbi,
    familiarLogicAbi,
    familiarProxyAbi,
    ibcBridgeAbi,
    stakerAbi,
} from "@/config/abis";

export interface FunctionInput {
    name: string;
    type: string;
    placeholder?: string;
    /** Treat a uint* value as an ether amount (converted with 18 decimals). */
    units?: 18;
}

export interface FunctionSpec {
    name: string;
    description: string;
    /** Read-only (eth_call) or state-changing (send transaction). */
    read?: boolean;
    inputs: FunctionInput[];
    /** Display bigint results in ether alongside the raw wei value. */
    resultUnits?: 18;
}

export interface ContractSpec {
    key: "DemoToken" | "AirdropClaim" | "IBC_Bridge" | "Staker" | "CoinFlipper" | "FamiliarProxy";
    name: string;
    category: string;
    description: string;
    docs: string;
    /** ABI used for reads. Defaults to `abi`. */
    readAbi: readonly unknown[];
    /** ABI used for writes. Defaults to `abi`. */
    writeAbi: readonly unknown[];
    functions: FunctionSpec[];
}

const functions = {
    faucet: { name: "faucet", description: "Mint 10 tokens to the caller.", inputs: [] },
    mintTo: {
        name: "mintTo",
        description: "Mint tokens to an address (minter only).",
        inputs: [
            { name: "recipient", type: "address" },
            { name: "amount", type: "uint256", units: 18 },
        ],
    },
    burnFrom: {
        name: "burnFrom",
        description: "Burn tokens from an address (minter only).",
        inputs: [
            { name: "account", type: "address" },
            { name: "amount", type: "uint256", units: 18 },
        ],
    },
    balanceOf: {
        name: "balanceOf",
        description: "Token balance of an address.",
        read: true,
        resultUnits: 18,
        inputs: [{ name: "account", type: "address" }],
    },
    isMinter: {
        name: "isMinter",
        description: "Whether an address is whitelisted to mint/burn.",
        read: true,
        inputs: [{ name: "account", type: "address" }],
    },
    changeMinter: {
        name: "changeMinter",
        description: "Grant or revoke minter status (owner only).",
        inputs: [
            { name: "minter", type: "address" },
            { name: "active", type: "bool", placeholder: "true" },
        ],
    },
    approve: {
        name: "approve",
        description: "Approve an address to spend your tokens (required before airdrop deposit).",
        inputs: [
            { name: "spender", type: "address" },
            { name: "amount", type: "uint256", units: 18 },
        ],
    },
    deposit: {
        name: "depositERC20",
        description: "Deposit tokens into the airdrop for distribution.",
        inputs: [{ name: "amount", type: "uint256", units: 18 }],
    },
    claim: {
        name: "claim",
        description:
            "Claim a reward using a Merkle proof (comma-separated 0x leaves). The demo tree has a single recipient (the deployer), so an empty proof works only for that address.",
        inputs: [
            { name: "to", type: "address" },
            { name: "amount", type: "uint256", units: 18 },
            { name: "proof", type: "bytes32[]", placeholder: "leave empty for the demo recipient" },
        ],
    },
    hasClaimed: {
        name: "hasClaimed",
        description: "Whether an address has already claimed.",
        read: true,
        inputs: [{ name: "user", type: "address" }],
    },
    merkleRoot: {
        name: "s_merkleRoot",
        description: "The committed Merkle root of the airdrop.",
        read: true,
        inputs: [],
    },
    recover: {
        name: "recoverERC20",
        description: "Owner recovers unclaimed funds after the deadline.",
        inputs: [],
    },
    setAirdropToken: {
        name: "setAirdropToken",
        description: "Register the ERC20 to be distributed (owner only).",
        inputs: [{ name: "token", type: "address" }],
    },
    stake: {
        name: "stake",
        description: "Deposit staking tokens.",
        inputs: [{ name: "amount", type: "uint256", units: 18 }],
    },
    withdraw: {
        name: "withdraw",
        description: "Withdraw staked tokens.",
        inputs: [{ name: "amount", type: "uint256", units: 18 }],
    },
    getReward: { name: "getReward", description: "Claim accrued staking rewards.", inputs: [] },
    earned: {
        name: "earned",
        description: "Rewards accrued but unclaimed by an account.",
        read: true,
        resultUnits: 18,
        inputs: [{ name: "account", type: "address" }],
    },
    setRewardsDuration: {
        name: "setRewardsDuration",
        description: "Set reward period in seconds (owner only).",
        inputs: [{ name: "duration", type: "uint256", placeholder: "100" }],
    },
    setRewardAmount: {
        name: "setRewardAmount",
        description: "Set total reward amount and start the program (owner only).",
        inputs: [{ name: "amount", type: "uint256", units: 18 }],
    },
    dataSend: {
        name: "dataSend",
        description: "Burn tokens and emit a cross-chain transfer to the receiving chain.",
        inputs: [
            { name: "receiver", type: "address" },
            { name: "amount", type: "uint256", units: 18 },
            { name: "receivingChainId", type: "uint256", placeholder: "1337" },
        ],
    },
    getName: { name: "getName", description: "EIP-712 domain name.", read: true, inputs: [] },
    getVersion: { name: "getVersion", description: "EIP-712 domain version.", read: true, inputs: [] },
    getDomainHash: {
        name: "getDomainHash",
        description: "Registered domain hash for a chain id.",
        read: true,
        inputs: [{ name: "chainId", type: "uint256" }],
    },
    registerDomain: {
        name: "registerDomain",
        description: "Register a foreign chain domain (owner only).",
        inputs: [
            { name: "name", type: "string" },
            { name: "version", type: "string" },
            { name: "chainId", type: "uint256" },
            { name: "verifier", type: "address" },
        ],
    },
    placeBet: {
        name: "placeBet",
        description: "Place a bet (minimum 1 token).",
        inputs: [{ name: "amount", type: "uint256", units: 18 }],
    },
    startCoinFlip: { name: "startCoinFlip", description: "Request a random result from VRF.", inputs: [] },
    payOut: { name: "payOut", description: "Mint your remaining balance back as tokens.", inputs: [] },
    getPlayerBalance: {
        name: "getPlayerBalance",
        description: "In-game balance of a player.",
        read: true,
        resultUnits: 18,
        inputs: [{ name: "player", type: "address" }],
    },
    subscribe: { name: "subscribe", description: "Create/join a VRF subscription (owner only).", inputs: [] },
    fundOracle: { name: "fundOracle", description: "Fund the VRF subscription with LINK (owner only).", inputs: [] },
    changeAdmin: {
        name: "changeAdmin",
        description: "Transfer proxy admin (admin only).",
        inputs: [{ name: "newAdmin", type: "address" }],
    },
    renounceAdmin: { name: "renounceAdmin", description: "Renounce proxy admin (admin only).", inputs: [] },
    ownerOf: {
        name: "ownerOf",
        description: "Owner of a token id (routed to the logic contract).",
        read: true,
        inputs: [{ name: "tokenId", type: "uint256" }],
    },
    tokenURI: {
        name: "tokenURI",
        description: "Metadata URI for a token id (routed to the logic contract).",
        read: true,
        inputs: [{ name: "tokenId", type: "uint256" }],
    },
    totalSupply: { name: "totalSupply", description: "Total minted supply.", read: true, inputs: [] },
    getTokenBlueprint: {
        name: "getTokenBlueprint",
        description: "IMX blueprint data for a token id.",
        read: true,
        inputs: [{ name: "tokenId", type: "uint256" }],
    },
};

export const contractSpecs: ContractSpec[] = [
    {
        key: "DemoToken",
        name: "ERC20 Token",
        category: "DeFi · Token",
        description:
            "A minimal ERC20 with owner-managed minter whitelist and a public faucet. Used as the base asset across the other demos.",
        docs: "/contracts/docs/erc20.md",
        readAbi: demoTokenAbi,
        writeAbi: demoTokenAbi,
        functions: [functions.faucet, functions.mintTo, functions.burnFrom, functions.approve, functions.balanceOf, functions.isMinter, functions.changeMinter],
    },
    {
        key: "AirdropClaim",
        name: "Merkle Airdrop",
        category: "DeFi · Airdrop",
        description:
            "Pull-based airdrop. The sponsor deposits tokens and commits a Merkle root; recipients claim their allocation with a proof.",
        docs: "/contracts/docs/merkle-airdrop.md",
        readAbi: airdropClaimAbi,
        writeAbi: airdropClaimAbi,
        functions: [functions.merkleRoot, functions.hasClaimed, functions.deposit, functions.claim, functions.setAirdropToken, functions.recover],
    },
    {
        key: "IBC_Bridge",
        name: "Cross-Chain Bridge",
        category: "Infrastructure",
        description:
            "Self-sovereign bridge gateway. EIP-712 signed messages and per-receiver nonces move tokens across chains (burn/mint).",
        docs: "/contracts/docs/ibc-bridge.md",
        readAbi: ibcBridgeAbi,
        writeAbi: ibcBridgeAbi,
        functions: [functions.getName, functions.getVersion, functions.getDomainHash, functions.registerDomain, functions.dataSend],
    },
    {
        key: "Staker",
        name: "Staking dApp",
        category: "DeFi · Staking",
        description:
            "Synthetix-style staking rewards. Users stake to earn a reward token over an admin-configured duration.",
        docs: "/contracts/docs/staking.md",
        readAbi: stakerAbi,
        writeAbi: stakerAbi,
        functions: [functions.earned, functions.stake, functions.withdraw, functions.getReward, functions.setRewardsDuration, functions.setRewardAmount],
    },
{
        key: "CoinFlipper",
        name: "Oracle Game",
        category: "GameFi · Oracle",
        description:
            "Coin-flip gambling game using Chainlink VRF v2 for tamper-proof randomness. On a local Anvil node the VRF callback must be fulfilled manually against the mock coordinator before payOut.",
        docs: "/contracts/docs/oracle.md",
        readAbi: coinFlipperAbi,
        writeAbi: coinFlipperAbi,
        functions: [functions.getPlayerBalance, functions.placeBet, functions.startCoinFlip, functions.payOut],
    },
    {
        key: "FamiliarProxy",
        name: "Upgradeable NFT",
        category: "GameFi · NFT",
        description:
            "Transparent proxy NFT with role routing (admin / IMX / users) and IMX L2 minting. Reads use the logic contract ABI through the proxy; admin writes target the proxy. Note: the proxy routes the admin to the admin implementation, so NFT reads require a non-admin account (e.g. Anvil account #1).",
        docs: "/contracts/docs/upgradable-nft.md",
        readAbi: familiarLogicAbi,
        writeAbi: familiarProxyAbi,
        functions: [
            functions.ownerOf,
            functions.tokenURI,
            functions.totalSupply,
            functions.getTokenBlueprint,
            functions.changeAdmin,
            functions.renounceAdmin,
        ],
    },
];