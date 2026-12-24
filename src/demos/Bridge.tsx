import { useState } from "react";
import { isHash } from "viem";
import type { AttestResult, Attestation } from "../../worker/attest";
import { ActionButton, ActivityFeed, AddressLink, AmountField, DemoPage, TxStatus, useDemoBalance, Value } from "../components/ui";
import { tokenBridgeAbi } from "../generated/abis";
import { addressOf, getClient, getNetwork, main, remote } from "../lib/chain";
import { amount, parseAmount, short } from "../lib/format";
import { useLive } from "../lib/live";
import { load, save } from "../lib/storage";
import { useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const bridgeAt = (chainId: number) => ({ address: addressOf("TokenBridge", chainId), abi: tokenBridgeAbi }) as const;
const STORAGE_KEY = `bridge-${addressOf("TokenBridge")}`;

interface InFlight { hash: string; sourceChainId: number }
interface Progress { result: AttestResult; next?: Attestation; delivered: boolean }

async function loadProgress({ hash, sourceChainId }: InFlight): Promise<Progress> {
  const response = await fetch(`/api/attest?chainId=${sourceChainId}&tx=${hash}`);
  if (!response.ok) throw new Error("Attester unavailable");
  const result = (await response.json()) as AttestResult;
  if (result.status !== "ready") return { result, delivered: false };
  const flags = await Promise.all(
    result.attestations.map(async (a) => {
      const client = getClient(a.destinationChainId);
      const bridge = bridgeAt(a.destinationChainId);
      const digest = await client.readContract({
        ...bridge, functionName: "hashTransfer",
        args: [BigInt(a.sourceChainId), addressOf("TokenBridge", a.sourceChainId), BigInt(a.nonce), a.recipient, BigInt(a.amount)],
      });
      return client.readContract({ ...bridge, functionName: "s_delivered", args: [digest] });
    }),
  );
  const next = result.attestations.find((_, i) => !flags[i]);
  return { result, next, delivered: !next };
}

function Transfer({ transfer, onClose }: { transfer: InFlight; onClose: () => void }) {
  const { data, failed } = useLive(`transfer-${transfer.hash}`, () => loadProgress(transfer), 4_000);
  const deliver = useTx();
  const source = getNetwork(transfer.sourceChainId);
  const destination = source === main ? remote : main;
  const attestation: Attestation | undefined = data?.next;
  const delivered = !!data?.delivered;
  const step = delivered ? 3 : attestation ? 2 : 1;

  return (
    <section className="panel">
      <h2>{delivered ? "Delivered" : "Transfer in progress"}</h2>
      <ol className="steps">
        <li className="complete">
          <strong>Burned on {source.name}</strong>
          <span><code>{short(transfer.hash)}</code></span>
        </li>
        <li className={step > 1 ? "complete" : "current"}>
          <strong>Signed by the attester</strong>
          <span>
            {delivered ? "Signature accepted by the other chain." : attestation ? `Transfer ${attestation.nonce} signed for ${amount(BigInt(attestation.amount))} DEMO.`
              : failed ? "The attester can't be reached. Your transfer is safe, and this page keeps trying."
              : data?.result.status === "pending" ? `Waiting for confirmations: ${data.result.confirmations} of ${data.result.required}.`
              : data?.result.status === "not-found" ? "No bridge transfer found in that transaction yet."
              : "Checking the transaction…"}
          </span>
        </li>
        <li className={step > 2 ? "complete" : step === 2 ? "current" : ""}>
          <strong>Minted on {destination.name}</strong>
          <span>{delivered ? "Your tokens have arrived." : "You submit the signature yourself, so you need test ETH there too."}</span>
        </li>
      </ol>
      <div className="actions">
        {!delivered && (
          <ActionButton
            busy={deliver.busy}
            disabled={!attestation}
            onClick={() => {
              const a = attestation!;
              void deliver.send({
                chainId: a.destinationChainId, ...bridgeAt(a.destinationChainId), functionName: "deliver",
                args: [BigInt(a.sourceChainId), BigInt(a.nonce), a.recipient, BigInt(a.amount), a.signature],
              });
            }}
          >
            Deliver on {destination.name}
          </ActionButton>
        )}
        <button type="button" className="button secondary" onClick={onClose}>{delivered ? "Send another" : "Close"}</button>
      </div>
      {!delivered && <p className="muted">To come back to this transfer later, keep its transaction hash: <code className="wrap">{transfer.hash}</code></p>}
      {destination.faucet && !delivered && <p className="muted">Need gas on {destination.name}? <a href={destination.faucet} target="_blank" rel="noreferrer">Get test ETH</a>.</p>}
      <TxStatus state={deliver.state} done="Delivered." />
    </section>
  );
}

export function Bridge() {
  const { account } = useWallet();
  const [transfer, setTransferState] = useState(() => load<InFlight>(STORAGE_KEY));
  const [chosen, setSource] = useState(main);
  const source = transfer ? getNetwork(transfer.sourceChainId) : chosen;
  const destination = source === main ? remote : main;
  const mainBalance = useDemoBalance(main.chain.id);
  const remoteBalance = useDemoBalance(remote.chain.id);
  const [value, setValue] = useState("10");
  const parsed = parseAmount(value);
  const [resume, setResume] = useState("");
  const setTransfer = (next: InFlight | undefined) => { save(STORAGE_KEY, next); setTransferState(next); };
  const send = useTx();

  async function submit() {
    const receipt = await send.send({
      chainId: source.chain.id, ...bridgeAt(source.chain.id), functionName: "send",
      args: [BigInt(destination.chain.id), account, parsed],
      spends: { token: addressOf("DemoToken", source.chain.id), amount: parsed! },
    });
    if (receipt) setTransfer({ hash: receipt.transactionHash, sourceChainId: source.chain.id });
  }

  return (
    <DemoPage
      title="Cross-chain bridge"
      lead={`Move DEMO between ${main.name} and ${remote.name}. Tokens are burned on one side and minted on the other.`}
      contracts={[main, remote].map((n) => ({
        name: `TokenBridge on ${n.name}`, address: addressOf("TokenBridge", n.chain.id), chainId: n.chain.id, source: "src/bridge/TokenBridge.sol",
      }))}
      points={[
        "An off-chain attester watches for burns and signs an EIP-712 message. The other chain checks that signature.",
        "Each message works once, for one bridge on one chain, and can arrive in any order.",
        "The attester has to be trusted. If its key leaks, a daily minting cap slows the damage until the bridge is paused or the key replaced.",
      ]}
      aside={
        <ActivityFeed
          address={addressOf("TokenBridge")}
          abi={tokenBridgeAbi}
          describe={{
            Sent: ({ sender, amount: value }) => <><AddressLink address={sender} /> sent {amount(value)} to {remote.name}</>,
            Delivered: ({ recipient, amount: value }) => <>{amount(value)} arrived for <AddressLink address={recipient} /></>,
          }}
        />
      }
    >
      <div className="lanes">
        {[source, destination].map((network, i) => {
          const balance = network === main ? mainBalance : remoteBalance;
          return <div key={network.chain.id} className="lane">
            <small>{i === 0 ? "From" : "To"}</small>
            <strong>{network.name}</strong>
            <span>{account ? <><Value of={balance}>{amount(balance.data)}</Value> DEMO</> : "Balance shows when connected"}</span>
          </div>;
        })}
        {!transfer && <button type="button" className="button secondary swap" onClick={() => setSource(destination)}>Swap direction</button>}
      </div>
      {transfer ? <Transfer key={transfer.hash} transfer={transfer} onClose={() => setTransfer(undefined)} /> : (
        <>
          <section className="panel">
            <h2>Send to {destination.name}</h2>
            <AmountField label="Amount" value={value} onChange={setValue} hint="Up to 1,000 DEMO per transfer." />
            <ActionButton busy={send.busy} disabled={!parsed} onClick={() => void submit()}>Burn on {source.name}</ActionButton>
            <TxStatus state={send.state} />
          </section>
          <section className="panel">
            <h2>Resume a transfer</h2>
            <p>Left before the tokens arrived? Paste the transaction hash from {source.name}.</p>
            <label className="field">
              <span>Transaction hash</span>
              <input value={resume} onChange={(e) => setResume(e.target.value.trim())} placeholder="0x…" spellCheck={false} />
            </label>
            <button type="button" className="button secondary" disabled={!isHash(resume)} onClick={() => setTransfer({ hash: resume, sourceChainId: source.chain.id })}>Find transfer</button>
          </section>
        </>
      )}
    </DemoPage>
  );
}
