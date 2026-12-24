import { type Address, getAddress, slice, zeroAddress } from "viem";
import { ActionButton, ActivityFeed, AddressLink, DemoPage, TxStatus } from "../components/ui";
import { familiarFactoryAbi, familiarV2Abi } from "../generated/abis";
import { addressOf, getClient, main } from "../lib/chain";
import { useLive } from "../lib/live";
import { useTx } from "../lib/tx";
import { useWallet } from "../lib/wallet";

const factory = { address: addressOf("FamiliarFactory"), abi: familiarFactoryAbi } as const;
// keccak256("eip1967.proxy.implementation") - 1
const IMPLEMENTATION_SLOT = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
const SHOWN = 6;

interface Familiar { id: bigint; image: string; level?: bigint; mine: boolean }

function readImage(uri: string): string {
  const { image } = JSON.parse(atob(uri.slice(uri.indexOf(",") + 1))) as { image: string };
  return image.startsWith("data:image/svg+xml;base64,") ? image : "";
}

async function loadCollection(address: Address, account: Address) {
  const client = getClient(main.chain.id);
  const nft = { address, abi: familiarV2Abi } as const;
  const [version, supply, slot] = await Promise.all([
    client.readContract({ ...nft, functionName: "version" }),
    client.readContract({ ...nft, functionName: "totalSupply" }),
    client.getStorageAt({ address, slot: IMPLEMENTATION_SLOT }),
  ]);
  const count = Math.min(Number(supply), SHOWN);
  const familiars = await Promise.all(
    Array.from({ length: count }, async (_, i): Promise<Familiar> => {
      const id = supply - BigInt(i);
      const [uri, owner, level] = await Promise.all([
        client.readContract({ ...nft, functionName: "tokenURI", args: [id] }),
        client.readContract({ ...nft, functionName: "ownerOf", args: [id] }),
        version === "2" ? client.readContract({ ...nft, functionName: "level", args: [id] }) : undefined,
      ]);
      return { id, image: readImage(uri), level, mine: owner === account };
    }),
  );
  return { version, supply, implementation: getAddress(slice(slot!, 12)), familiars };
}

export function Nft() {
  const { account } = useWallet();
  const client = getClient(main.chain.id);
  const versions = useLive("nft-implementations", async () => {
    const [v1, v2] = await Promise.all([
      client.readContract({ ...factory, functionName: "i_implementationV1" }),
      client.readContract({ ...factory, functionName: "i_implementationV2" }),
    ]);
    return { v1, v2 };
  }, 600_000).data;
  const latest = useLive(account ? `collection-${account}` : null, () =>
    client.readContract({ ...factory, functionName: "s_latestCollection", args: [account!] }),
  );
  const address = latest.data;
  const exists = !!address && address !== zeroAddress;
  const liveCollection = useLive(exists && account ? `nft-${address}-${account}` : null, () => loadCollection(address!, account!));
  const collection = liveCollection.data;
  const failed = latest.failed || liveCollection.failed;
  const upgraded = collection?.version === "2";

  const create = useTx();
  const tx = useTx();
  const call = { chainId: main.chain.id, address: address!, abi: familiarV2Abi } as const;

  return (
    <DemoPage
      title="Upgradeable NFT"
      lead="Get a collection of your own, then upgrade its code while it's live. The address, owners and artwork stay the same, and a new feature appears."
      contracts={[
        { name: "FamiliarFactory", address: factory.address, source: "src/nft/FamiliarFactory.sol" },
        ...(versions ? [
          { name: "Version 1 code", address: versions.v1, source: "src/nft/FamiliarV1.sol" },
          { name: "Version 2 code", address: versions.v2, source: "src/nft/FamiliarV2.sol" },
        ] : []),
      ]}
      points={[
        "Your collection is a small proxy that borrows its code from a shared contract. Upgrading changes one stored address.",
        "Standard UUPS proxies, with storage laid out by ERC-7201 so versions can't overwrite each other's data.",
        "Only you can upgrade your collection. The factory keeps no control over it.",
        "The artwork is drawn by the contract itself, with no image hosting that could disappear.",
      ]}
      aside={
        <ActivityFeed
          address={factory.address}
          abi={familiarFactoryAbi}
          describe={{ CollectionCreated: ({ owner, collection }) => <><AddressLink address={owner} /> created <AddressLink address={collection} /></> }}
        />
      }
    >
      {!collection && account && address !== zeroAddress ? (
        <section className="panel">
          <h2>Your collection</h2>
          {failed ? <p className="muted">Your collection can't be loaded right now. This page keeps trying.</p>
            : <span className="skeleton block" role="img" aria-label="Loading" />}
        </section>
      ) : !collection ? (
        <section className="panel">
          <h2>Create your collection</h2>
          <p>Deploys a version 1 collection that you own.</p>
          <ActionButton busy={create.busy} onClick={() => void create.send({ chainId: main.chain.id, ...factory, functionName: "createCollection" })}>
            Create collection
          </ActionButton>
          <TxStatus state={create.state} />
        </section>
      ) : (
        <>
          <section className="panel">
            <h2>Your collection</h2>
            <dl className="proxy">
              <div><dt>Collection address</dt><dd><AddressLink address={address!} /><small>Never changes</small></dd></div>
              <div><dt>Code it runs</dt><dd><AddressLink address={collection.implementation} /><small>Version {collection.version}</small></dd></div>
            </dl>
            <div className="actions">
              <ActionButton busy={tx.busy} onClick={() => void tx.send({ ...call, functionName: "mint" })}>Mint a familiar</ActionButton>
              {!upgraded && (
                <ActionButton secondary busy={tx.busy} disabled={!versions || collection.supply === 0n} onClick={() => void tx.send({ ...call, functionName: "upgradeToAndCall", args: [versions!.v2, "0x"] })}>
                  Upgrade to version 2
                </ActionButton>
              )}
              {upgraded && (
                <ActionButton secondary busy={tx.busy} onClick={() => void tx.send({ chainId: main.chain.id, ...factory, functionName: "createCollection" })}>
                  Start over with a new collection
                </ActionButton>
              )}
            </div>
            <p className="muted">
              {upgraded ? "Version 2 is live. Train a familiar to raise its level and change its picture."
                : collection.supply === 0n ? "Mint one first, so you can see it survive the upgrade."
                : "Now upgrade. Version 2 adds training."}
            </p>
            <TxStatus state={tx.state} />
          </section>
          <ul className="gallery">
            {collection.familiars.map((f) => (
              <li key={String(f.id)}>
                <img src={f.image} alt={`Familiar number ${f.id}`} width={200} height={200} />
                <div>
                  <strong>#{String(f.id)}</strong>
                  {f.level !== undefined && <span>Level {String(f.level)}</span>}
                </div>
                {upgraded && f.mine && (
                  <button type="button" className="button secondary" disabled={tx.busy || f.level === 5n} onClick={() => void tx.send({ ...call, functionName: "train", args: [f.id] })}>
                    {f.level === 5n ? "Top level" : "Train"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </DemoPage>
  );
}
