import { useState } from "react";
import { type Abi, parseGwei, parseEventLogs } from "viem";
import { ActionButton, ActivityFeed, AddressLink, AmountField, DemoPage, Stat, TxStatus, Value } from "../components/ui";
import { coinFlipAbi } from "../generated/abis";
import { addressOf, getClient, IS_LOCAL, main } from "../lib/chain";
import { amount, duration, parseAmount } from "../lib/format";
import { refreshAll, useLive, useNow } from "../lib/live";
import { load, save } from "../lib/storage";
import { useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const game = { address: addressOf("CoinFlip"), abi: coinFlipAbi } as const;
const REFUND_DELAY = 25 * 3600;
const STATUS = ["none", "pending", "won", "lost", "refunded"] as const;

const wrapperAbi = [
  {
    type: "function", name: "estimateRequestPriceNative", stateMutability: "view",
    inputs: [{ type: "uint32" }, { type: "uint32" }, { type: "uint256" }], outputs: [{ type: "uint256" }],
  },
] as const;
const mockAbi = [
  { type: "function", name: "fulfill", stateMutability: "nonpayable", inputs: [{ type: "uint256" }, { type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

/** The fee depends on the gas price of the final transaction, so send a margin. The contract returns the excess. */
async function quoteFee(): Promise<bigint> {
  const client = getClient(main.chain.id);
  const [wrapper, gasLimit, gasPrice] = await Promise.all([
    client.readContract({ ...game, functionName: "i_vrfV2PlusWrapper" }),
    client.readContract({ ...game, functionName: "CALLBACK_GAS_LIMIT" }),
    client.getGasPrice(),
  ]);
  const padded = gasPrice * 5n > parseGwei("0.1") ? gasPrice * 5n : parseGwei("0.1");
  return client.readContract({
    address: wrapper, abi: wrapperAbi, functionName: "estimateRequestPriceNative", args: [gasLimit, 1, padded],
  });
}

export function CoinFlip() {
  const { account } = useWallet();
  const client = getClient(main.chain.id);
  const now = useNow();
  const bankroll = useLive("flip-bankroll", () => client.readContract({ ...game, functionName: "bankroll" }));

  const storageKey = `flip-${game.address}-${account}`;
  const [placed, setPlaced] = useState<{ key: string; id: string }>();
  const lastId = placed?.key === storageKey ? placed.id : load<string>(storageKey);
  const flip = useLive(account ? `flip-${account}-${lastId}` : null, async () => {
    const active = await client.readContract({ ...game, functionName: "s_activeFlip", args: [account!] });
    // Remember the flip so its result still shows if the page was reloaded while it was pending.
    if (active) save(storageKey, active.toString());
    const id = active || (lastId ? BigInt(lastId) : 0n);
    if (!id) return null;
    const [, placedAt, status, heads, stake] = await client.readContract({ ...game, functionName: "s_flips", args: [id] });
    return { id, placedAt: Number(placedAt), status: STATUS[status]!, heads, stake };
  }, 2_000).data;

  const [heads, setHeads] = useState(true);
  const [value, setValue] = useState("5");
  const parsed = parseAmount(value);
  const bet = useTx();
  const settle = useTx();
  const [quoteError, setQuoteError] = useState(false);

  const pending = flip?.status === "pending";
  const landedHeads = flip?.status === "won" ? flip.heads : flip?.status === "lost" ? !flip.heads : heads;
  const refundIn = flip ? Math.ceil(flip.placedAt + REFUND_DELAY - now) : 0;

  async function place() {
    setQuoteError(false);
    let fee: bigint;
    try {
      fee = await quoteFee();
    } catch {
      return setQuoteError(true);
    }
    const receipt = await bet.send({
      chainId: main.chain.id, ...game, functionName: "flip", args: [heads, parsed], value: fee,
      spends: { token: addressOf("DemoToken"), amount: parsed! },
    });
    const event = receipt && parseEventLogs({ abi: coinFlipAbi, eventName: "FlipPlaced", logs: receipt.logs })[0];
    if (event) {
      const id = event.args.requestId.toString();
      save(storageKey, id);
      setPlaced({ key: storageKey, id });
      refreshAll();
    }
  }

  return (
    <DemoPage
      title="Coin flip"
      lead="A double-or-nothing bet, settled by a random number nobody can predict or tamper with."
      contracts={[{ name: "CoinFlip", address: game.address, source: "src/oracle/CoinFlip.sol" }]}
      points={[
        "Randomness comes from Chainlink VRF v2.5, with a cryptographic proof checked on-chain.",
        "Winnings are set aside when you bet, so the contract can always pay.",
        "If the oracle never answers, you get your bet back after 25 hours.",
        "The contract has no owner and no house edge.",
      ]}
      aside={
        <ActivityFeed
          address={game.address}
          abi={coinFlipAbi}
          describe={{
            FlipPlaced: ({ player, heads, stake }) => <><AddressLink address={player} /> bet {amount(stake)} on {heads ? "heads" : "tails"}</>,
            FlipSettled: ({ player, won, payout }) => won ? <><AddressLink address={player} /> won {amount(payout)}</> : <><AddressLink address={player} /> lost</>,
            FlipRefunded: ({ player }) => <><AddressLink address={player} /> was refunded</>,
          }}
        />
      }
    >
      <dl className="stats">
        <Stat label="Bankroll"><Value of={bankroll}>{amount(bankroll.data, 0)}</Value> DEMO</Stat>
        <Stat label="Odds">50 / 50</Stat>
        <Stat label="Pays">2×</Stat>
      </dl>
      <section className="panel coin-panel">
        <div className="coin" aria-hidden="true">{pending ? "?" : landedHeads ? "H" : "T"}</div>
        <div role="status">
          <h2>
            {pending ? "Waiting for the oracle"
              : flip?.status === "won" ? `${landedHeads ? "Heads" : "Tails"}. You won ${amount(flip.stake * 2n)} DEMO`
              : flip?.status === "lost" ? `${landedHeads ? "Heads" : "Tails"}. You lost ${amount(flip.stake)} DEMO`
              : flip?.status === "refunded" ? "Your bet was refunded"
              : "Pick a side"}
          </h2>
          <p className="muted">
            {pending
              ? refundIn > 0 ? `Usually takes under a minute. If no answer comes, you can take your bet back in ${duration(refundIn)}.` : "The oracle didn't answer. You can take your bet back."
              : "Your wallet will ask twice: once to approve the bet, once to place it."}
          </p>
        </div>
      </section>
      <section className="panel">
        <h2>Place a bet</h2>
        <fieldset className="choice">
          <legend>Side</legend>
          {[true, false].map((side) => (
            <label key={String(side)}>
              <input type="radio" name="side" checked={heads === side} onChange={() => setHeads(side)} />
              {side ? "Heads" : "Tails"}
            </label>
          ))}
        </fieldset>
        <AmountField label="Bet" value={value} onChange={setValue} hint="From 1 to 50 DEMO. You also pay a tiny oracle fee in test ETH." />
        <div className="actions">
          <ActionButton busy={bet.busy} disabled={!parsed || pending} onClick={() => void place()}>Flip the coin</ActionButton>
          {pending && refundIn <= 0 && (
            <ActionButton secondary busy={settle.busy} onClick={() => void settle.send({ chainId: main.chain.id, ...game, functionName: "refund", args: [flip.id] })}>
              Take the bet back
            </ActionButton>
          )}
          {IS_LOCAL && pending && (
            <ActionButton
              secondary
              busy={settle.busy}
              onClick={() => void settle.send({
                chainId: main.chain.id, address: addressOf("MockVRFWrapper"), abi: mockAbi as unknown as Abi, functionName: "fulfill",
                args: [flip.id, BigInt(Math.floor(Math.random() * 2 ** 32))],
              })}
            >
              Answer as the oracle (local only)
            </ActionButton>
          )}
        </div>
        {quoteError && <p className="status error" role="alert">The oracle fee can't be read right now. Try again.</p>}
        <TxStatus state={bet.state} done="Bet placed." />
        <TxStatus state={settle.state} />
      </section>
    </DemoPage>
  );
}
