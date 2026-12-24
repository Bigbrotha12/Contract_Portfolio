import { useMemo, useState } from "react";
import { getAddress, isAddress, parseEventLogs } from "viem";
import { ActionButton, ActivityFeed, AddressLink, DemoPage, Stat, TxStatus, Value } from "../components/ui";
import { merkleAirdropAbi } from "../generated/abis";
import { addressOf, getClient, main } from "../lib/chain";
import { amount, parseAmount, short } from "../lib/format";
import { useLive } from "../lib/live";
import { buildTree, type Entry, getProof, type MerkleTree } from "../lib/merkle";
import { load, save } from "../lib/storage";
import { useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const airdrop = { address: addressOf("MerkleAirdrop"), abi: merkleAirdropAbi } as const;
const DURATION = 30n * 86400n;
const MAX_ENTRIES = 8;
const STORAGE_KEY = `airdrop-${airdrop.address}`;

interface Row { account: string; amount: string }
interface Saved { id: string; rows: Row[] }

const samples: Row[] = [0x11, 0x22, 0x33, 0x44].map((n) => ({ account: `0x${n.toString(16).repeat(20)}`, amount: "5" }));

function toEntries(rows: Row[]): Entry[] | undefined {
  const entries = rows.map((row) => ({ account: row.account, amount: parseAmount(row.amount) }));
  if (!entries.length || entries.some((e) => !isAddress(e.account) || !e.amount)) return undefined;
  if (new Set(entries.map((e) => e.account.toLowerCase())).size !== entries.length) return undefined;
  return entries.map((e) => ({ account: getAddress(e.account), amount: e.amount! }));
}

function TreeView({ tree, entries, selected }: { tree: MerkleTree; entries: Entry[]; selected: number }) {
  const width = Math.max(340, entries.length * 84);
  const rowHeight = 74;
  const height = (tree.levels.length - 1) * rowHeight + 76;
  const x = (level: number, index: number): number => {
    if (level === 0) return ((index + 0.5) * width) / entries.length;
    const right = index * 2 + 1 < tree.levels[level - 1]!.length ? index * 2 + 1 : index * 2;
    return (x(level - 1, index * 2) + x(level - 1, right)) / 2;
  };
  const y = (level: number) => height - 48 - level * rowHeight;
  const role = (level: number, index: number) => {
    const onPath = selected >> level;
    if (index === onPath) return "path";
    return level < tree.levels.length - 1 && index === (onPath ^ 1) ? "proof" : "";
  };
  return (
    <figure className="tree">
      <svg viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width * 1.4 }} role="img" aria-label={`Merkle tree with ${entries.length} recipients`}>
        {tree.levels.slice(0, -1).flatMap((nodes, level) =>
          nodes.map((_, i) => (
            <line
              key={`${level}-${i}`} className={role(level, i)}
              x1={x(level, i)} y1={y(level)} x2={x(level + 1, i >> 1)} y2={y(level + 1)}
            />
          )),
        )}
        {tree.levels.flatMap((nodes, level) =>
          nodes.map((hash, i) => (
            <g key={`${level}-${i}`} className={role(level, i)} transform={`translate(${x(level, i)} ${y(level)})`}>
              <rect x={-34} y={-14} width={68} height={28} rx={5} />
              <text dy={4}>{hash.slice(2, 8)}</text>
              {level === 0 && <text className="owner" dy={32}>{entries[i]!.account.slice(0, 6)}</text>}
            </g>
          )),
        )}
      </svg>
      <figcaption>
        <span className="key path">Computed from the claim</span>
        <span className="key proof">Supplied as proof</span>
        <span>The top node is the only thing stored on-chain.</span>
      </figcaption>
    </figure>
  );
}

function Campaign({ saved, onReset }: { saved: Saved; onReset: () => void }) {
  const client = getClient(main.chain.id);
  const entries = useMemo(() => toEntries(saved.rows)!, [saved]);
  const tree = useMemo(() => buildTree(entries), [entries]);
  const [selected, setSelected] = useState(0);
  const claim = useTx();
  const id = BigInt(saved.id);
  const live = useLive(`campaign-${saved.id}`, async () => {
    const [campaign, ...claimed] = await Promise.all([
      client.readContract({ ...airdrop, functionName: "s_campaigns", args: [id] }),
      ...entries.map((e) => client.readContract({ ...airdrop, functionName: "s_claimed", args: [id, e.account] })),
    ]);
    return { deadline: Number(campaign[1]), remaining: campaign[3], claimed };
  });
  const state = live.data;
  const proof = getProof(tree, selected);
  const entry = entries[selected]!;

  return (
    <section className="panel">
      <h2>Airdrop #{saved.id}</h2>
      <p>
        <Value of={live}>{state && `${amount(state.remaining)} DEMO left to claim, open until ${new Date(state.deadline * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`}</Value>{" "}
        Choose a recipient to see the proof that gets them paid.
      </p>
      <TreeView tree={tree} entries={entries} selected={selected} />
      <ul className="recipients">
        {entries.map((e, i) => (
          <li key={e.account}>
            <label>
              <input type="radio" name="recipient" checked={selected === i} onChange={() => setSelected(i)} />
              <code>{short(e.account)}</code>
            </label>
            <span>{amount(e.amount)} DEMO</span>
            <span className={state?.claimed[i] ? "ok" : "muted"}><Value of={live}>{state?.claimed[i] ? "Claimed" : "Unclaimed"}</Value></span>
          </li>
        ))}
      </ul>
      <p className="muted">
        Proof for {short(entry.account)}: {proof.length ? proof.map((p) => <code key={p} title={p}>{short(p)} </code>) : "none needed for a single recipient."}
      </p>
      <div className="actions">
        <ActionButton
          busy={claim.busy}
          disabled={!state || state.claimed[selected]}
          onClick={() => void claim.send({ chainId: main.chain.id, ...airdrop, functionName: "claim", args: [id, entry.account, entry.amount, proof] })}
        >
          Claim for {short(entry.account)}
        </ActionButton>
        <button type="button" className="button secondary" onClick={onReset}>Start another airdrop</button>
      </div>
      <TxStatus state={claim.state} done="Proof accepted. Tokens sent." />
    </section>
  );
}

export function Airdrop() {
  const { account } = useWallet();
  const client = getClient(main.chain.id);
  const count = useLive("campaign-count", () => client.readContract({ ...airdrop, functionName: "s_campaignCount" }));
  const [saved, setSaved] = useState(() => load<Saved>(STORAGE_KEY));
  const [edited, setEdited] = useState<Row[]>();
  const rows = edited ?? (account ? [{ account, amount: "10" }, ...samples.slice(0, 3)] : samples);
  const entries = toEntries(rows);
  const tree = useMemo(() => entries && buildTree(entries), [JSON.stringify(rows)]);
  const total = entries?.reduce((sum, e) => sum + e.amount, 0n);
  const create = useTx();

  const edit = (index: number, change: Partial<Row>) => setEdited(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));

  async function submit() {
    const receipt = await create.send({
      chainId: main.chain.id, ...airdrop, functionName: "createCampaign", args: [tree!.root, total, DURATION],
      spends: { token: addressOf("DemoToken"), amount: total! },
    });
    const event = receipt && parseEventLogs({ abi: merkleAirdropAbi, eventName: "CampaignCreated", logs: receipt.logs })[0];
    if (event) {
      const next = { id: event.args.campaignId.toString(), rows };
      save(STORAGE_KEY, next);
      setSaved(next);
    }
  }

  return (
    <DemoPage
      title="Merkle airdrop"
      lead="Pay a list of people without storing the list on-chain. Only a 32-byte fingerprint of it is saved, and each person proves they're on it."
      contracts={[{ name: "MerkleAirdrop", address: airdrop.address, source: "src/airdrop/MerkleAirdrop.sol" }]}
      points={[
        "Costs the same to create for ten recipients or a million.",
        "Anyone can run an airdrop, and each one has its own escrow, so none can spend another's tokens.",
        "Entries are hashed twice, which blocks a known way to forge proofs from inner nodes.",
        "Unclaimed tokens go back to the sponsor only after the deadline.",
      ]}
      aside={
        <ActivityFeed
          address={airdrop.address}
          abi={merkleAirdropAbi}
          describe={{
            CampaignCreated: ({ campaignId, funding }) => <>Airdrop #{String(campaignId)} opened with {amount(funding)}</>,
            Claimed: ({ campaignId, account, amount: value }) => <><AddressLink address={account} /> claimed {amount(value)} from #{String(campaignId)}</>,
            Reclaimed: ({ campaignId, amount: value }) => <>{amount(value)} returned from #{String(campaignId)}</>,
          }}
        />
      }
    >
      <dl className="stats"><Stat label="Airdrops created"><Value of={count}>{count.data?.toString()}</Value></Stat></dl>
      {saved ? (
        <Campaign key={saved.id} saved={saved} onReset={() => { save(STORAGE_KEY, undefined); setSaved(undefined); setEdited(undefined); }} />
      ) : (
        <section className="panel">
          <h2>Create an airdrop</h2>
          <p>Edit the list and watch the tree change. {account ? "Your own address comes first, so you can claim." : "Connect a wallet to add your own address."}</p>
          <ul className="rows">
            {rows.map((row, i) => (
              <li key={i}>
                <input aria-label={`Recipient ${i + 1}`} value={row.account} placeholder="0x…" spellCheck={false} onChange={(e) => edit(i, { account: e.target.value.trim() })} />
                <input aria-label={`Amount for recipient ${i + 1}`} className="small" inputMode="decimal" value={row.amount} onChange={(e) => edit(i, { amount: e.target.value })} />
                <button type="button" className="link" aria-label={`Remove recipient ${i + 1}`} disabled={rows.length === 1} onClick={() => setEdited(rows.filter((_, j) => j !== i))}>Remove</button>
              </li>
            ))}
          </ul>
          <button type="button" className="link" disabled={rows.length >= MAX_ENTRIES} onClick={() => setEdited([...rows, { account: "", amount: "5" }])}>Add a recipient</button>
          {tree && entries ? <TreeView tree={tree} entries={entries} selected={0} /> : (
            <p className="status">Every row needs a valid, unique address and an amount.</p>
          )}
          <ActionButton busy={create.busy} disabled={!tree} onClick={() => void submit()}>
            {total ? `Fund with ${amount(total)} DEMO` : "Fund airdrop"}
          </ActionButton>
          <TxStatus state={create.state} />
        </section>
      )}
    </DemoPage>
  );
}
