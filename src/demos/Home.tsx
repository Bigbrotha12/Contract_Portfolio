import type { ReactNode } from "react";
import { coinFlipAbi, demoTokenAbi, merkleAirdropAbi, stakingRewardsAbi, tokenBridgeAbi } from "../generated/abis";
import { Link } from "../components/Router";
import { sourceLink, Value } from "../components/ui";
import { addressOf, getClient, main, remote } from "../lib/chain";
import { amount } from "../lib/format";
import { useLive } from "../lib/live";

export function Home() {
  const client = getClient(main.chain.id);
  const block = useLive("block", () => client.getBlockNumber({ cacheTime: 0 }), 2_000);
  const stats = useLive("home", async () => {
    const [supply, rate, campaigns, sent, bankroll] = await Promise.all([
      client.readContract({ address: addressOf("DemoToken"), abi: demoTokenAbi, functionName: "totalSupply" }),
      client.readContract({ address: addressOf("StakingRewards"), abi: stakingRewardsAbi, functionName: "s_rewardRate" }),
      client.readContract({ address: addressOf("MerkleAirdrop"), abi: merkleAirdropAbi, functionName: "s_campaignCount" }),
      client.readContract({ address: addressOf("TokenBridge"), abi: tokenBridgeAbi, functionName: "s_nextNonce", args: [BigInt(remote.chain.id)] }),
      client.readContract({ address: addressOf("CoinFlip"), abi: coinFlipAbi, functionName: "bankroll" }),
    ]);
    return { supply, rate, campaigns, sent, bankroll };
  }, 15_000);
  const data = stats.data;
  const live = (value: ReactNode) => <Value of={stats}>{value}</Value>;

  const demos: { to: string; title: string; text: string; value: ReactNode; label: string }[] = [
    { to: "/token", title: "ERC20 token", text: "Mint test tokens from a public faucet and send them.", value: live(amount(data?.supply, 0)), label: "DEMO in supply" },
    { to: "/staking", title: "Staking rewards", text: "Deposit tokens and watch rewards build up every second.", value: live(data && amount(data.rate * 3600n, 0)), label: "RWD paid per hour" },
    { to: "/airdrop", title: "Merkle airdrop", text: "Pay a list of people while storing only its fingerprint.", value: live(data?.campaigns.toString()), label: "airdrops created" },
    { to: "/bridge", title: "Cross-chain bridge", text: "Move tokens between two networks with signed messages.", value: live(data?.sent.toString()), label: `transfers to ${remote.name}` },
    { to: "/coin-flip", title: "Coin flip", text: "Bet on a random number that comes with a proof of fairness.", value: live(amount(data?.bankroll, 0)), label: "DEMO in the bankroll" },
    { to: "/nft", title: "Upgradeable NFT", text: "Replace the code of your own live NFT collection.", value: "V1 → V2", label: "upgrade it yourself" },
  ];

  return (
    <>
      <header className="hero">
        <h1>Six smart contracts you can try yourself</h1>
        <p className="lead">
          They run on {main.name}, a public test network. Everything below is read live from the chain. Connect a wallet to use them, with free tokens that have no value.
        </p>
        <p className="chain">
          <span className={block.failed ? "dot off" : "dot"} />
          {block.failed && !block.data ? `${main.name} can't be reached right now` : <>{main.name}, block <b><Value of={block}>{block.data?.toLocaleString("en-US")}</Value></b></>}
        </p>
      </header>
      <ul className="index">
        {demos.map((demo) => (
          <li key={demo.to}>
            <Link to={demo.to}>
              <span className="index-text"><strong>{demo.title}</strong><span>{demo.text}</span></span>
              <span className="index-value"><b>{demo.value}</b><span>{demo.label}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="about">
        <h2>How they were checked</h2>
        <p>
          Every contract has unit, fuzz and invariant tests, and a static analysis scan on each change. The{" "}
          <a href={sourceLink("SECURITY-REVIEW.md")} target="_blank" rel="noreferrer">internal security review</a> is public. No outside firm has audited them, so don't reuse them with real money as they are.
        </p>
      </section>
    </>
  );
}
