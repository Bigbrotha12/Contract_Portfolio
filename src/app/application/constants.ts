import { Contract } from "@/types/Contract";
import { ContractName } from "@/types/ContractName";
import { Network } from "@/types/Network";
import { NetworkName } from "@/types/NetworkName";
import { ConnectionData } from "@/types/ConnectionData";
import { W3Transaction } from "@/types/W3Transaction";
import DemoToken from "@/contracts/out/DemoToken.sol/DemoToken.json";
import Airdrop from "@/contracts/out/AirdropClaim.sol/AirdropClaim.json";
import Bridge from "@/contracts/out/IBC_Bridge.sol/IBC_Bridge.json";
import Lottery from "@/contracts/out/CoinFlipper.sol/CoinFlipper.json";
import Staker from "@/contracts/out/Staker.sol/Staker.json";
import TokenNFT from "@/contracts/out/FamiliarLogic.sol/FamiliarLogic.json";


export const Contracts: Map<ContractName, Contract> = new Map<ContractName, Contract>([
    ["Token", {
        name: "Token",
        instances:
            [
                {
                    network: "Goerli",
                    address: "0xbb8e8e55a3b9247f46f96b61c5c51f7b2fb21495"
                },
                {
                    network: "BNB Chain Testnet",
                    address: "0xfB1686D1993508019BbFef53c5065009874cd1a9"
                },
                {
                    network: "Polygon Mumbai",
                    address: "0xBb91f367dD50cF80f55EF836c7A46E8dc0D79f55"
                }
            ],
        abi: DemoToken.abi
    }],
    ["Airdrop", {
        name: "Airdrop",
        instances:
            [
                {
                    network: "Goerli",
                    address: "0x8e6e0f41a6582e73bf3d5844d444ceb6232fcc9b"
                },
                {
                    network: "BNB Chain Testnet",
                    address: "0x6c755f9644E0ABa078450211aA1320bCbE2647AF"
                },
                {
                    network: "Polygon Mumbai",
                    address: "0xfB1686D1993508019BbFef53c5065009874cd1a9"
                }
            ],
        abi: Airdrop.abi
    }],
    ["Bridge", {
        name: "Bridge",
        instances:
        [
            {
                network: "Goerli",
                address: "0x28408975393ba195305ebe5f5936ce749da67b4a"
            },
            {
                network: "BNB Chain Testnet",
                address: "0xB7Eaa855Fa6432D0597F297BaCE4613c33a075d1"
            },
            {
                network: "Polygon Mumbai",
                address: "0x2EF8390d0ED43fD98B785AE414Bb5dd5364d621B"
            }
        ],
        abi: Bridge.abi
    }],
    ["Lottery", {
        name: "Lottery",
        instances:
        [
            {
                network: "Goerli",
                address: "0x264847ac7de3b943c8f9baa050416d6b6211dc03"
            },
            {
                network: "BNB Chain Testnet",
                address: "0xBb8E8e55a3B9247F46f96B61C5c51f7B2fB21495"
            },
            {
                network: "Polygon Mumbai",
                address: "0x036D097BB3C11DD3a0F6e22fbe521d6b48dc1FBc"
            }
        ],
        abi: Lottery.abi
    }],
    ["Staker", {
        name: "Staker",
        instances:
        [
            {
                network: "Goerli",
                address: "0x6569f311501132ccc5503d043dc676f55d1bcda8"
            },
            {
                network: "BNB Chain Testnet",
                address: "0xf7EC61fA7fd5250d7913D330d0Ae57B5594D0f40"
            },
            {
                network: "Polygon Mumbai",
                address: "0x264847AC7de3b943C8f9BAA050416d6b6211DC03"
            }
        ],
        abi: Staker.abi
    }],
    ["TokenNFT", {
        name: "TokenNFT",
        instances:
        [
            {
                network: "Goerli",
                address: "0x23b8b7c013a43692ea40c5ced1a2f2aa1afc21f6"
            },
            {
                network: "BNB Chain Testnet",
                address: "0xd4d1D0238186bED528351851A413a02d7c7c1482"
            },
            {
                network: "Polygon Mumbai",
                address: "0x609E32A30D6F758a2D3513E85B8C6aA5A791Dffb"
            }
        ],
        abi: TokenNFT.abi
    }],
    ["Empty", {
        name: "Empty",
        instances:[],
        abi: Staker.abi
    }]
]);

export const Networks: Map<NetworkName, Network> = new Map<NetworkName, Network>([
    ["Not Connected", {
        name: "Not Connected",
        icon: "/application/images/solidity-icon.png",
        id: 0,
        hexID: "0x0",
        explorer: '',
        rpcUrl: '',
        faucet: null
    }],
    ["Ethereum", {
        name: "Ethereum",
        icon: "/application/images/ethereum-icon.png",
        id: 1,
        hexID: "0x1",
        explorer: "https://etherscan.io/",
        rpcUrl: "https://rpc.ankr.com/eth",
        faucet: null
    }],
    ["Goerli", {
        name: "Goerli",
        icon: "/application/images/goerli-icon.png",
        id: 5,
        hexID: "0x5",
        explorer: "https://goerli.etherscan.io",
        rpcUrl: "https://goerli.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161",
        faucet: "https://faucetlink.to/goerli"
    }],
    ["Binance Smart Chain", {
        name: "Binance Smart Chain",
        icon: "/application/images/bnbmain-icon.png",
        id: 56,
        hexID: "0x38",
        explorer: "https://bscscan.com",
        rpcUrl: "https://bsc-dataseed.binance.org/",
        faucet: null
    }],
    ["BNB Chain Testnet", {
        name: "BNB Chain Testnet",
        icon: "/application/images/bnbtest-icon.png",
        id: 97,
        hexID: "0x61",
        explorer: "https://testnet.bscscan.com",
        rpcUrl: "https://data-seed-prebsc-2-s3.binance.org:8545",
        faucet: "https://testnet.bnbchain.org/faucet-smart"
    }],
    ["Polygon", {
        name: "Polygon",
        icon: "/application/images/polygonmain-icon.png",
        id: 137,
        hexID: "0x89",
        explorer: "https://explorer.matic.network/",
        rpcUrl: "https://polygon-rpc.com",
        faucet: null
    }],
    ["Polygon Mumbai", {
        name: "Polygon Mumbai",
        icon: "/application/images/polygontest-icon.png",
        id: 80001,
        hexID: "0x13881",
        explorer: "https://mumbai.polygonscan.com/",
        rpcUrl: "https://rpc-mumbai.maticvigil.com",
        faucet: "https://faucet.polygon.technology/"
    }]
]);

export const defaultConnection: ConnectionData = {
    account: '',
    contract: Contracts.get("Empty")!,
    network: Networks.get("Not Connected")!,
    transactions: new Map<string, W3Transaction>()
}