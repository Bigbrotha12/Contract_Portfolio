import { ContainerConstants } from "@/types/ContainerConstants";

export const HeaderConstants: ContainerConstants = {
    title: "Homepage Navigator",
    items: [
        { title: 'Home', icon: null, content: "/" },
        { title: 'Services', icon: null, content: "/#services" },
        { title: 'About', icon: null, content: "/#about" },
        { title: 'Portfolio', icon: null, content: "/#portfolio" },
        { title: 'Skills', icon: null, content: "/#skills" },
        { title: 'Explorer', icon: null, content: "/explorer" },
        { title: 'Contact', icon: null, content: "/#contact" }
    ],
    id: ""
}

export const HeadshotConstants: ContainerConstants = {
    title: "",
    items: [],
    id: "home"
}

export const ServicesConstants: ContainerConstants = {
    title: "Services",
    items: [
        { title: "Smart Contract Development", icon: null, content: "Secure Solidity contracts built with the Foundry toolchain, test-first development, and audited best practices." },
        { title: "DeFi & Token Engineering", icon: null, content: "ERC20 economics, staking rewards, airdrops, and oracles — from tokenomics to on-chain mechanics." },
        { title: "Cross-Chain & Infrastructure", icon: null, content: "Bridges, EIP-712 signature schemes, and upgradeable proxy patterns for production systems." },
    ],
    id: "services"
}

export const AboutConstants: ContainerConstants = {
    title: "About Me",
    items: [
        { title: "Blockchain Developer", icon: "/static/homepage/images/stock-solidity.jpeg", content: "I build smart contracts and decentralized applications, from token standards to cross-chain protocols." },
        { title: "Open Source", icon: "/static/homepage/images/stock-dapp.jpeg", content: "This repository is a live portfolio of production-oriented smart contracts, each with tests and deploy scripts." },
    ],
    id: "about"
}

export const PortfolioConstants: ContainerConstants = {
    title: "Portfolio",
    items: [
        { title: "ERC20 Token", icon: "/static/homepage/images/stock-solidity.jpeg", content: "https://github.com/Bigbrotha12/Contract_Portfolio/blob/master/contracts/src/erc20/DemoToken.sol" },
        { title: "Merkle Airdrop", icon: "/static/homepage/images/stock-dapp.jpeg", content: "https://github.com/Bigbrotha12/Contract_Portfolio/blob/master/contracts/src/airdrop/AirdropClaim.sol" },
        { title: "Cross-Chain Bridge", icon: "/static/homepage/images/stock-dapp.jpeg", content: "https://github.com/Bigbrotha12/Contract_Portfolio/blob/master/contracts/src/ibc-bridge/IBC_Bridge.sol" },
        { title: "Staking dApp", icon: "/static/homepage/images/stock-solidity.jpeg", content: "https://github.com/Bigbrotha12/Contract_Portfolio/blob/master/contracts/src/staking/Staker.sol" },
        { title: "Oracle Game", icon: "/static/homepage/images/stock-dapp.jpeg", content: "https://github.com/Bigbrotha12/Contract_Portfolio/blob/master/contracts/src/oracle/CoinFlipper.sol" },
        { title: "Upgradeable NFT", icon: "/static/homepage/images/stock-solidity.jpeg", content: "https://github.com/Bigbrotha12/Contract_Portfolio/blob/master/contracts/src/upgradable-nft/FamiliarProxy.sol" },
    ],
    id: "portfolio"
}

export const SkillsConstants: ContainerConstants = {
    title: "My Skills",
    items: [
        { title: 'Solidity', icon: "/static/homepage/images/twitter-icon.png", content: "forge, foundry, hardhat, deployments" },
        { title: 'DeFi', icon: "/static/homepage/images/twitter-icon.png", content: "erc20, staking, airdrops, oracles" },
        { title: 'Web3', icon: "/static/homepage/images/twitter-icon.png", content: "wallet integration, ethers, viem, wagmi" },
    ],
    id: "skills"
}

export const ContactConstants: ContainerConstants = {
    title: "Contact Section",
    items: [],
    id: "contact"
}

export const  FooterConstants: ContainerConstants = {
    title: "",
    items: [
        { title: "LinkedIn", content: "https://www.linkedin.com/in/rafaelmendoza64", icon: "/static/homepage/images/twitter-icon.png" },
        { title: "Github", content: "https://github.com/Bigbrotha12", icon: "/static/homepage/images/twitter-icon.png" },
        { title: "Twitter", content: "https://x.com/RafaelM27764900", icon: "/static/homepage/images/twitter-icon.png" },
    ],
    id: ""
}