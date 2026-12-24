import { useState } from "react";
import { formatUnits } from "viem";
import { ActionButton, ActivityFeed, AddressLink, AmountField, DemoPage, Stat, TxStatus, useDemoBalance, Value } from "../components/ui";
import { stakingRewardsAbi } from "../generated/abis";
import { addressOf, getClient, main } from "../lib/chain";
import { amount, parseAmount } from "../lib/format";
import { useLive, useNow } from "../lib/live";
import { useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const staking = { address: addressOf("StakingRewards"), abi: stakingRewardsAbi } as const;

export function Staking() {
  const { account } = useWallet();
  const client = getClient(main.chain.id);
  const balance = useDemoBalance();
  const liveProgram = useLive("staking-program", async () => {
    const [rate, total, finishAt] = await Promise.all([
      client.readContract({ ...staking, functionName: "s_rewardRate" }),
      client.readContract({ ...staking, functionName: "s_totalStaked" }),
      client.readContract({ ...staking, functionName: "s_finishAt" }),
    ]);
    return { rate, total, finishAt: Number(finishAt) };
  });
  const program = liveProgram.data;
  const livePosition = useLive(account ? `staking-${account}` : null, async () => {
    const [staked, earned] = await Promise.all([
      client.readContract({ ...staking, functionName: "s_staked", args: [account!] }),
      client.readContract({ ...staking, functionName: "earned", args: [account!] }),
    ]);
    return { staked, earned, readAt: Date.now() / 1000 };
  });
  const position = livePosition.data;

  const now = useNow(200);
  const active = !!program && now < program.finishAt;
  const share = position && program?.total ? Number(position.staked) / Number(program.total) : 0;
  const ratePerSecond = active ? Number(formatUnits(program.rate, 18)) * share : 0;
  const earned = position && Number(formatUnits(position.earned, 18)) + Math.max(0, now - position.readAt) * ratePerSecond;
  const [whole, fraction] = (earned ?? 0).toFixed(5).split(".");
  const hasPosition = !!position && (position.staked > 0n || position.earned > 0n);

  const stake = useTx();
  const exit = useTx();
  const [value, setValue] = useState("10");
  const parsed = parseAmount(value);
  const call = { chainId: main.chain.id, ...staking };

  return (
    <DemoPage
      title="Staking rewards"
      lead="Deposit DEMO and earn RWD every second, in proportion to your share of the pool."
      contracts={[
        { name: "StakingRewards", address: staking.address, source: "src/staking/StakingRewards.sol" },
        { name: "RewardToken", address: addressOf("RewardToken"), source: "src/token/RewardToken.sol" },
      ]}
      points={[
        "One running total of reward per token pays any number of stakers without looping over them.",
        "The whole reward is deposited before a program starts, so payouts are always covered.",
        "The owner can start programs but can't touch stakes or change terms while one runs.",
      ]}
      aside={
        <ActivityFeed
          address={staking.address}
          abi={stakingRewardsAbi}
          describe={{
            Staked: ({ user, amount: value }) => <><AddressLink address={user} /> staked {amount(value)}</>,
            Withdrawn: ({ user, amount: value }) => <><AddressLink address={user} /> withdrew {amount(value)}</>,
            RewardPaid: ({ user, amount: value }) => <><AddressLink address={user} /> claimed {amount(value, 4)} RWD</>,
          }}
        />
      }
    >
      <dl className="stats">
        <Stat label="Pool pays out"><Value of={liveProgram}>{program && `${amount(program.rate * 3600n, 0)} RWD/h`}</Value></Stat>
        <Stat label="Total staked"><Value of={liveProgram}>{amount(program?.total)}</Value></Stat>
        <Stat label="Program ends">
          <Value of={liveProgram}>
            {program && new Date(program.finishAt * 1000).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
          </Value>
        </Stat>
      </dl>
      <section className="panel">
        <h2>Your position</h2>
        <p className="ticker" aria-live="off">
          {account && !position ? <Value of={livePosition}>{null}</Value> : <>{Number(whole).toLocaleString("en-US")}<span className="point">.</span>{fraction}</>}{" "}
          <small>RWD earned</small>
        </p>
        <p className="muted">
          {account && position?.staked ? `${amount(position.staked)} DEMO staked, ${(share * 100).toFixed(1)}% of the pool.` : account && !position ? <Value of={livePosition}>{null}</Value> : "You have nothing staked yet. Stake some DEMO below to start earning."}
        </p>
        {hasPosition && <div className="actions">
          <ActionButton busy={exit.busy} disabled={!earned} onClick={() => void exit.send({ ...call, functionName: "claimReward" })}>
            Claim rewards
          </ActionButton>
          <ActionButton secondary busy={exit.busy} disabled={!position.staked} onClick={() => void exit.send({ ...call, functionName: "withdraw", args: [position.staked] })}>
            Withdraw everything
          </ActionButton>
        </div>}
        <TxStatus state={exit.state} />
      </section>
      <section className="panel">
        <h2>Stake</h2>
        <AmountField label="Amount" value={value} onChange={setValue} hint={account && `You have ${amount(balance.data)} DEMO.`} />
        <ActionButton
          secondary={hasPosition}
          busy={stake.busy}
          disabled={!parsed}
          onClick={() => void stake.send({ ...call, functionName: "stake", args: [parsed], spends: { token: addressOf("DemoToken"), amount: parsed! } })}
        >
          Stake DEMO
        </ActionButton>
        <TxStatus state={stake.state} done="Staked. You're earning now." />
      </section>
    </DemoPage>
  );
}
