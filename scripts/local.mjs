// Runs the whole project locally: two Anvil chains, the contracts, and the built site with its attester.
// Needs Foundry on PATH. Stop with Ctrl+C.
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
// Anvil's public development keys. Never use them anywhere else.
const deployerKey = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const attesterKey = "0x2a871d0798f97d79848a013d4936a73bf4cc922c825d33c1cf7073dff6d409c6";
const attester = "0xa0Ee7A142d267C1f36714E4a8F75612F20a79720";
const chains = [["8545", "31337"], ["8546", "31338"]];

const children = chains.map(([port, id]) =>
  spawn("anvil", ["--port", port, "--chain-id", id, "--block-time", "2", "--silent"], { stdio: "inherit" }),
);
const stop = () => children.forEach((child) => child.kill());
process.on("exit", stop);
process.on("SIGINT", () => process.exit(0));
process.on("SIGTERM", () => process.exit(0));

const run = (command, args, options = {}) => execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });

for (const [port] of chains) {
  for (let i = 0; ; i++) {
    try {
      await fetch(`http://127.0.0.1:${port}`, { method: "POST", headers: { "content-type": "application/json" }, body: '{"jsonrpc":"2.0","id":1,"method":"eth_chainId"}' });
      break;
    } catch (error) {
      if (i > 50) throw error;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  run("forge", ["script", "script/Deploy.s.sol", "--rpc-url", `http://127.0.0.1:${port}`, "--private-key", deployerKey, "--broadcast", "--silent"], {
    cwd: `${root}/contracts`,
    env: { ...process.env, ATTESTER: attester },
  });
}
run("npm", ["run", "build:local"]);
children.push(
  spawn("npx", ["wrangler", "dev", "--port", "8787", "--var", "NETWORK:local", "--var", `ATTESTER_PRIVATE_KEY:${attesterKey}`], { cwd: root, stdio: "inherit" }),
);
console.log("\nSite: http://127.0.0.1:8787\n");
