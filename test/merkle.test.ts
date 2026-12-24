import type { Address, Hex } from "viem";
import { describe, expect, it } from "vitest";
import { buildTree, type Entry, getProof, hashLeaf, hashPair } from "../src/lib/merkle";

const entries = (count: number): Entry[] =>
  Array.from({ length: count }, (_, i) => ({
    account: `0x${(i + 1).toString(16).padStart(40, "0")}` as Address,
    amount: BigInt(i + 1),
  }));

describe("merkle tree", () => {
  it("matches the root in contracts/test/MerkleAirdrop.t.sol", () => {
    const tree = buildTree([
      { account: `0x${"11".repeat(20)}`, amount: 1n },
      { account: `0x${"22".repeat(20)}`, amount: 2n },
    ]);
    expect(tree.root).toBe("0xc483bd7f540edcc7b3ce5bbbed3993990bfa99995b9af85ba26fd87ae82073db");
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])("produces valid proofs for %i entries", (count) => {
    const list = entries(count);
    const tree = buildTree(list);
    list.forEach((entry, i) => {
      const root = getProof(tree, i).reduce<Hex>((hash, sibling) => hashPair(hash, sibling), hashLeaf(entry));
      expect(root).toBe(tree.root);
    });
  });
});
