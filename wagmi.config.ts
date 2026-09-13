import { defineConfig } from "@wagmi/cli";
import { foundry } from "@wagmi/cli/plugins";

export default defineConfig({
    out: "src/generated.ts",
    plugins: [
        foundry({
            project: "./contracts",
            include: [
                "DemoToken.sol/DemoToken.json",
                "AirdropClaim.sol/AirdropClaim.json",
                "IBC_Bridge.sol/IBC_Bridge.json",
                "Staker.sol/Staker.json",
                "CoinFlipper.sol/CoinFlipper.json",
                "FamiliarProxy.sol/FamiliarProxy.json",
                "FamiliarLogic.sol/FamiliarLogic.json",
                "FamiliarAdmin.sol/FamiliarAdmin.json",
                "FamiliarIMX.sol/FamiliarIMX.json",
            ],
        }),
    ],
});