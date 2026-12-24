import { type ComponentType, useEffect } from "react";
import { Link, usePath } from "./components/Router";
import { WalletBar, WalletMenu } from "./components/WalletBar";
import { Airdrop } from "./demos/Airdrop";
import { Bridge } from "./demos/Bridge";
import { CoinFlip } from "./demos/CoinFlip";
import { Home } from "./demos/Home";
import { Nft } from "./demos/Nft";
import { Staking } from "./demos/Staking";
import { Token } from "./demos/Token";

const pages: { path: string; label: string; page: ComponentType }[] = [
  { path: "/token", label: "Token", page: Token },
  { path: "/staking", label: "Staking", page: Staking },
  { path: "/airdrop", label: "Airdrop", page: Airdrop },
  { path: "/bridge", label: "Bridge", page: Bridge },
  { path: "/coin-flip", label: "Coin flip", page: CoinFlip },
  { path: "/nft", label: "NFT", page: Nft },
];

function NotFound() {
  return <header className="hero"><h1>Page not found</h1><p className="lead"><Link to="/">See all six demos</Link></p></header>;
}

export function App() {
  const path = usePath().replace(/\/+$/, "") || "/";
  const current = pages.find((p) => p.path === path);
  const Page = current?.page ?? (path === "/" ? Home : NotFound);

  useEffect(() => {
    document.title = current ? `${current.label} · Smart contract demos` : "Smart contract demos · Rafael Mendoza";
  }, [current]);

  return (
    <>
      <div className="topbar">
        <Link to="/" className="brand">Smart contract demos</Link>
        <nav aria-label="Demos">
          {pages.map((p) => (
            <Link key={p.path} to={p.path} aria-current={p === current ? "page" : undefined}>{p.label}</Link>
          ))}
        </nav>
        <WalletBar />
      </div>
      <main><Page key={path} /></main>
      <footer>
        <span>Built by Rafael Mendoza</span>
        <a href="https://github.com/Bigbrotha12/Contract_Portfolio" target="_blank" rel="noreferrer">Source on GitHub</a>
      </footer>
      <WalletMenu />
    </>
  );
}
