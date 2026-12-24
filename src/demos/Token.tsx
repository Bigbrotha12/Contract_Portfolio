import { useState } from "react";
import { isAddress } from "viem";
import { ActionButton, ActivityFeed, AddressLink, AmountField, DemoPage, Stat, TxStatus, useDemoBalance, Value } from "../components/ui";
import { demoTokenAbi } from "../generated/abis";
import { addressOf, getClient, main } from "../lib/chain";
import { amount, duration, parseAmount } from "../lib/format";
import { useLive, useNow } from "../lib/live";
import { useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const token = { address: addressOf("DemoToken"), abi: demoTokenAbi } as const;
const ZERO = "0x0000000000000000000000000000000000000000";

export function Token() {
  const { account } = useWallet();
  const client = getClient(main.chain.id);
  const balance = useDemoBalance();
  const supply = useLive("token-supply", () => client.readContract({ ...token, functionName: "totalSupply" }));
  const nextAt = useLive(account ? `faucet-${account}` : null, () =>
    client.readContract({ ...token, functionName: "s_nextFaucetAt", args: [account!] }),
  ).data;
  const now = useNow();
  const wait = nextAt ? Math.max(0, Math.ceil(Number(nextAt) - now)) : 0;

  const faucet = useTx();
  const transfer = useTx();
  const [to, setTo] = useState("");
  const [value, setValue] = useState("5");
  const parsed = parseAmount(value);

  return (
    <DemoPage
      title="ERC20 token"
      lead="DEMO is the token every other demo uses. Anyone can mint 100 an hour from its faucet."
      contracts={[{ name: "DemoToken", address: token.address, source: "src/token/DemoToken.sol" }]}
      points={[
        "Approved contracts can mint, but nobody can burn or move your tokens without your allowance.",
        "Supports EIP-2612 permits, so an approval can be a signature instead of a transaction.",
        "Ownership moves in two steps, so it can't be sent to a wrong address by accident.",
      ]}
      aside={
        <ActivityFeed
          address={token.address}
          abi={demoTokenAbi}
          describe={{
            Transfer: ({ from, to, value }) =>
              from === ZERO ? <>{amount(value)} minted to <AddressLink address={to} /></>
              : to === ZERO ? <>{amount(value)} burned by <AddressLink address={from} /></>
              : <>{amount(value)} sent to <AddressLink address={to} /></>,
          }}
        />
      }
    >
      <dl className="stats">
        <Stat label="Total supply"><Value of={supply}>{amount(supply.data, 0)}</Value></Stat>
        <Stat label="Your balance">{account ? <Value of={balance}>{amount(balance.data)}</Value> : "–"}</Stat>
      </dl>
      <section className="panel">
        <h2>Use the faucet</h2>
        <p>Mints 100 DEMO to your wallet.</p>
        <ActionButton secondary={wait > 0} busy={faucet.busy} disabled={wait > 0} onClick={() => void faucet.send({ chainId: main.chain.id, ...token, functionName: "faucet" })}>
          {account && wait > 0 ? `Available in ${duration(wait)}` : "Get 100 DEMO"}
        </ActionButton>
        <TxStatus state={faucet.state} done="100 DEMO received." />
      </section>
      <section className="panel">
        <h2>Send tokens</h2>
        <label className="field">
          <span>Recipient address</span>
          <input value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="0x…" spellCheck={false} />
          {to && !isAddress(to) && <small className="bad">That isn't a valid address.</small>}
        </label>
        <AmountField label="Amount" value={value} onChange={setValue} />
        <ActionButton
          secondary={wait === 0}
          busy={transfer.busy}
          disabled={!isAddress(to) || !parsed}
          onClick={() => void transfer.send({ chainId: main.chain.id, ...token, functionName: "transfer", args: [to, parsed] })}
        >
          Send DEMO
        </ActionButton>
        <TxStatus state={transfer.state} done="Sent." />
      </section>
    </DemoPage>
  );
}
