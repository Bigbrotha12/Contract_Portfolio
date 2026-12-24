import { useEffect, useRef, useState } from "react";
import { demoTokenAbi } from "../generated/abis";
import { addressOf, getClient, main } from "../lib/chain";
import { amount, short } from "../lib/format";
import { useLive } from "../lib/live";
import { explainError, useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";
import { usePath } from "./Router";
import { TxStatus, useDemoBalance, Value } from "./ui";

export function WalletBar() {
  const { account, disconnect, setMenuOpen } = useWallet();
  const balance = useDemoBalance();
  const eth = useLive(account ? `eth-${account}` : null, () => getClient(main.chain.id).getBalance({ address: account! })).data;
  const faucet = useTx();
  const isHome = usePath() === "/";

  if (!account) {
    return <button type="button" className={isHome ? "button" : "button secondary"} onClick={() => setMenuOpen(true)}>Connect wallet</button>;
  }
  return (
    <div className="wallet">
      <div className="wallet-row">
        <span className="balance"><Value of={balance}>{amount(balance.data)}</Value> DEMO</span>
        <button
          type="button"
          className="button secondary"
          disabled={faucet.busy}
          onClick={() =>
            void faucet.send({
              chainId: main.chain.id, address: addressOf("DemoToken"), abi: demoTokenAbi, functionName: "faucet",
            })
          }
        >
          {faucet.busy ? "Working…" : "Get 100 DEMO"}
        </button>
        <button type="button" className="link" onClick={disconnect} title={`Disconnect ${account}`}>
          <code>{short(account)}</code> Disconnect
        </button>
      </div>
      {eth === 0n && main.faucet && (
        <p className="status">
          Your wallet has no test ETH for gas. <a href={main.faucet} target="_blank" rel="noreferrer">Get some free</a>.
        </p>
      )}
      <TxStatus state={faucet.state} done="100 DEMO received." />
    </div>
  );
}

export function WalletMenu() {
  const { wallets, connect, menuOpen, setMenuOpen } = useWallet();
  const [error, setError] = useState<string>();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setError(undefined);
    if (menuOpen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [menuOpen]);

  return (
    <dialog ref={dialog} onClose={() => setMenuOpen(false)} onClick={(e) => e.target === dialog.current && setMenuOpen(false)}>
      <div className="dialog-body">
        <h2>Connect a wallet</h2>
        {wallets.length ? (
          <ul className="wallet-list">
            {wallets.map((wallet) => (
              <li key={wallet.id}>
                <button type="button" className="button secondary" onClick={() => connect(wallet).catch((e) => setError(explainError(e, main.chain.id)))}>
                  {wallet.icon?.startsWith("data:image/") && <img src={wallet.icon} alt="" width={24} height={24} />}
                  {wallet.name}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            No wallet was found in this browser. Install one such as{" "}
            <a href="https://metamask.io/download" target="_blank" rel="noreferrer">MetaMask</a> or{" "}
            <a href="https://rabby.io" target="_blank" rel="noreferrer">Rabby</a>, then reload this page.
          </p>
        )}
        <p className="muted">Everything here runs on test networks. The tokens have no value, and real funds are never used.</p>
        {error && <p className="status error" role="alert">{error}</p>}
        <button type="button" className="link" onClick={() => setMenuOpen(false)}>Close</button>
      </div>
    </dialog>
  );
}
