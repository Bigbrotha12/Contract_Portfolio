// Creates the bridge attester's key in .attester.env (once) and prints its address. The key itself is never printed.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { generatePrivateKey, privateKeyToAddress } from "viem/accounts";

const file = new URL("../.attester.env", import.meta.url);
if (!existsSync(file)) writeFileSync(file, `ATTESTER_PRIVATE_KEY=${generatePrivateKey()}\n`, { mode: 0o600 });
const key = /^ATTESTER_PRIVATE_KEY=(0x[0-9a-f]{64})$/m.exec(readFileSync(file, "utf8"))?.[1];
if (!key) throw new Error(".attester.env does not contain a valid ATTESTER_PRIVATE_KEY");
console.log(privateKeyToAddress(key));
