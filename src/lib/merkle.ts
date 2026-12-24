import { type Address, encodeAbiParameters, type Hex, keccak256 } from "viem";

export interface Entry {
  account: Address;
  amount: bigint;
}

export interface MerkleTree {
  /** levels[0] holds the leaves in display order; the last level holds the root. */
  levels: Hex[][];
  root: Hex;
}

export function hashLeaf({ account, amount }: Entry): Hex {
  return keccak256(keccak256(encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [account, amount])));
}

/** Sorted-pair hash, as used by OpenZeppelin's MerkleProof library. */
export function hashPair(a: Hex, b: Hex): Hex {
  const [left, right] = BigInt(a) < BigInt(b) ? [a, b] : [b, a];
  return keccak256(`0x${left.slice(2)}${right.slice(2)}`);
}

export function buildTree(entries: Entry[]): MerkleTree {
  if (entries.length === 0) throw new Error("A tree needs at least one entry");
  let level = entries.map(hashLeaf);
  const levels = [level];
  while (level.length > 1) {
    const next: Hex[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const right = level[i + 1];
      // An unpaired node moves up unchanged.
      next.push(right ? hashPair(level[i]!, right) : level[i]!);
    }
    level = next;
    levels.push(level);
  }
  return { levels, root: level[0]! };
}

export function getProof(tree: MerkleTree, index: number): Hex[] {
  const proof: Hex[] = [];
  for (const level of tree.levels.slice(0, -1)) {
    const sibling = level[index ^ 1];
    if (sibling) proof.push(sibling);
    index >>= 1;
  }
  return proof;
}
