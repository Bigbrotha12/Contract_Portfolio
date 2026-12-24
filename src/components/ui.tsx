import type { ReactNode } from "react";
import type { Abi, Address } from "viem";
import { demoTokenAbi } from "../generated/abis";
import { type Activity, loadActivity } from "../lib/activity";
import { addressOf, explorerLink, getClient, main } from "../lib/chain";
import { short, timeAgo } from "../lib/format";
import { type Live, useLive } from "../lib/live";
import type { TxState } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const REPOSITORY = "https://github.com/Bigbrotha12/Contract_Portfolio";

export const sourceLink = (path: string) => `${REPOSITORY}/blob/master/contracts/${path}`;

export function External({ href, children }: { href: string | undefined; children: ReactNode }) {
  if (!href) return <>{children}</>;
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function AddressLink({ address, chainId = main.chain.id }: { address: string; chainId?: number }) {
  return (
    <External href={explorerLink(chainId, "address", address)}>
      <code title={address}>{short(address)}</code>
    </External>
  );
}

/** Runs an action, or opens the wallet menu when no wallet is connected. */
export function ActionButton(props: {
  onClick: () => void;
  children: ReactNode;
  busy?: boolean;
  disabled?: boolean;
  secondary?: boolean;
}) {
  const { account, setMenuOpen } = useWallet();
  return (
    <button
      type="button"
      className={props.secondary ? "button secondary" : "button"}
      disabled={props.busy || (!!account && props.disabled)}
      onClick={() => (account ? props.onClick() : setMenuOpen(true))}
    >
      {props.busy ? "Working…" : props.children}
    </button>
  );
}

export function TxStatus({ state, done }: { state: TxState; done?: string }) {
  if (state.phase === "idle") return null;
  if (state.phase === "error") return <p className="status error" role="alert">{state.message}</p>;
  const link = state.hash && (
    <External href={explorerLink(state.chainId, "tx", state.hash)}>
      <code>{short(state.hash)}</code>
    </External>
  );
  if (state.phase === "done") return <p className="status ok" role="status">{done ?? "Confirmed."} {link}</p>;
  return (
    <p className="status" role="status">
      {state.phase === "wallet" ? `${state.step} in your wallet.` : <>Waiting for the network… {link}</>}
    </p>
  );
}

export function AmountField(props: { label: string; value: string; onChange: (value: string) => void; unit?: string; hint?: ReactNode }) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <span className="input-row">
        <input inputMode="decimal" value={props.value} onChange={(e) => props.onChange(e.target.value)} />
        <span className="unit">{props.unit ?? "DEMO"}</span>
      </span>
      {props.hint && <small>{props.hint}</small>}
    </label>
  );
}

/** Shows a grey shape until the live value arrives, or a dash if it can't be loaded. */
export function Value({ of, children }: { of: Live<unknown>; children: ReactNode }) {
  if (of.data !== undefined) return <>{children}</>;
  return of.failed ? <>–</> : <span className="skeleton" role="img" aria-label="Loading" />;
}

export function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function ActivityFeed(props: {
  address: Address;
  abi: Abi;
  describe: Record<string, (args: Record<string, any>) => ReactNode>;
}) {
  const { data, failed } = useLive<Activity[]>(
    `activity-${props.address}`,
    () => loadActivity(props.address, props.abi, Object.keys(props.describe)),
    20_000,
  );
  return (
    <section>
      <h2>Recent activity</h2>
      {data?.length ? (
        <ul className="activity">
          {data.map((item) => (
            <li key={item.id}>
              <span>{props.describe[item.name]!(item.args)}</span>
              <External href={explorerLink(main.chain.id, "tx", item.hash)}>
                {item.timestamp ? timeAgo(item.timestamp) : <code>{short(item.hash)}</code>}
              </External>
            </li>
          ))}
        </ul>
      ) : data || failed ? (
        <p className="muted">
          {data ? "Nothing yet. What people do here shows up in this list, and you could be the first." : "The activity list can't be loaded right now."}
        </p>
      ) : (
        <ul className="activity" role="img" aria-label="Loading">
          {[0, 1, 2].map((i) => <li key={i}><span className="skeleton wide" /></li>)}
        </ul>
      )}
    </section>
  );
}

export interface DemoPageProps {
  title: string;
  lead: string;
  children: ReactNode;
  contracts: { name: string; address: Address; source: string; chainId?: number }[];
  points: ReactNode[];
  aside?: ReactNode;
}

export function DemoPage({ title, lead, children, contracts, points, aside }: DemoPageProps) {
  return (
    <div className="demo">
      <header className="demo-head">
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
      </header>
      <div className="demo-main">{children}</div>
      <aside className="demo-side">
        <section>
          <h2>{contracts.length > 1 ? "Contracts" : "Contract"}</h2>
          <ul className="contracts">
            {contracts.map((c) => (
              <li key={`${c.name}-${c.chainId}`}>
                <External href={sourceLink(c.source)}>{c.name}</External>
                <AddressLink address={c.address} chainId={c.chainId} />
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>How it's built</h2>
          <ul className="points">{points.map((point, i) => <li key={i}>{point}</li>)}</ul>
        </section>
        {aside}
      </aside>
    </div>
  );
}

export function useDemoBalance(chainId: number = main.chain.id): Live<bigint> {
  const { account } = useWallet();
  return useLive(account ? `demo-balance-${chainId}-${account}` : null, () =>
    getClient(chainId).readContract({
      address: addressOf("DemoToken", chainId), abi: demoTokenAbi, functionName: "balanceOf", args: [account!],
    }),
  );
}
