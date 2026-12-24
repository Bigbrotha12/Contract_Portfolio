import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { deployments } from "./src/generated/deployments.ts";

export default defineConfig(({ mode, command }) => {
  if (command === "build" && mode === "production") {
    for (const chainId of [84532, 11155111]) {
      if (!deployments[chainId]) {
        throw new Error(`contracts/deployments/${chainId}.json is missing. Deploy the contracts first (see README).`);
      }
    }
  }
  return {
    plugins: [react()],
    server: { proxy: { "/api": "http://127.0.0.1:8787" } },
    test: { include: ["test/**/*.test.ts"] },
  };
});
