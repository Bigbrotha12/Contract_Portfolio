// SPDX-License-Identifier: MIT

pragma solidity 0.8.20;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {Script} from "forge-std/Script.sol";
import {FamiliarAdmin} from "./../src/upgradable-nft/FamiliarAdmin.sol";
import {FamiliarLogic} from "./../src/upgradable-nft/FamiliarLogic.sol";
import {FamiliarIMX} from "./../src/upgradable-nft/FamiliarIMX.sol";
import {FamiliarProxy, IERC165} from "./../src/upgradable-nft/FamiliarProxy.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                               CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

contract NFTScript is Script {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /// @notice Deploys the proxy and initializes the NFT logic implementation.
    /// @dev The account behind PRIVATE_KEY becomes the proxy admin and IMX role.
    function run() public returns (FamiliarLogic logic, FamiliarAdmin admin, FamiliarIMX imx, FamiliarProxy proxy) {
        uint256 adminPk = vm.envUint("PRIVATE_KEY");
        address adminRole = vm.addr(adminPk);
        address imxRole = vm.addr(vm.envUint("IMX_PRIVATE_KEY"));

        bytes[] memory initData = new bytes[](4);
        initData[0] = "1.0"; // Version
        initData[1] = "Familiar"; // Name
        initData[2] = "FAM"; // Symbol
        initData[3] = "https://picsum.photos/"; // RootURI

        vm.startBroadcast();

        logic = new FamiliarLogic(); /// <--- NFT Token
        admin = new FamiliarAdmin();
        imx = new FamiliarIMX();

        address[] memory routingConfig = new address[](4);
        routingConfig[0] = adminRole;
        routingConfig[1] = address(admin);
        routingConfig[2] = imxRole;
        routingConfig[3] = address(imx);

        proxy = new FamiliarProxy(routingConfig);

        vm.stopBroadcast();

        // upgradeInit is gated to the admin role, so broadcast as the admin.
        vm.startBroadcast(adminPk);
        proxy.upgradeInit(IERC165(address(logic)), initData);
        vm.stopBroadcast();
    }
}
