// SPDX-License-Identifier: MIT

pragma solidity 0.8.20;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {Script} from "forge-std/Script.sol";
import {DemoToken} from "./../src/erc20/DemoToken.sol";
import {AirdropClaim} from "./../src/airdrop/AirdropClaim.sol";
import {IBC_Bridge} from "./../src/ibc-bridge/IBC_Bridge.sol";
import {Staker} from "./../src/staking/Staker.sol";
import {CoinFlipper} from "./../src/oracle/CoinFlipper.sol";
import {VRFCoordinatorV2Mock} from "@chainlink/contracts/src/v0.8/mocks/VRFCoordinatorV2Mock.sol";
import {MockLinkToken} from "@chainlink/contracts/src/v0.8/mocks/MockLinkToken.sol";
import {LinkTokenInterface} from "@chainlink/contracts/src/v0.8/interfaces/LinkTokenInterface.sol";
import {FamiliarLogic} from "./../src/upgradable-nft/FamiliarLogic.sol";
import {FamiliarAdmin} from "./../src/upgradable-nft/FamiliarAdmin.sol";
import {FamiliarIMX} from "./../src/upgradable-nft/FamiliarIMX.sol";
import {FamiliarProxy, IERC165} from "./../src/upgradable-nft/FamiliarProxy.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                               CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @notice Deploys every portfolio contract to a local Anvil node.
/// @dev Requires `PRIVATE_KEY` (and optionally `IMX_PRIVATE_KEY`) in the environment.
/// @dev The deployed addresses are written to `contracts/broadcast/.../run-latest.json`;
/// @dev run `npm run deploy:addresses` afterwards to export them to the frontend explorer.
contract DeployAllScript is Script {
    uint256 internal constant REWARD = 10 ether;
    uint256 internal constant AIRDROP_DEADLINE = 10000;

    address internal s_admin;
    uint256 internal s_adminPk;

    DemoToken internal s_token;
    Staker internal s_staker;
    AirdropClaim internal s_airdrop;
    IBC_Bridge internal s_bridge;
    CoinFlipper internal s_flipper;
    FamiliarProxy internal s_proxy;

    function run() external {
        s_adminPk = vm.envUint("PRIVATE_KEY");
        s_admin = vm.addr(s_adminPk);

        vm.startBroadcast(s_adminPk);

        _deployToken();
        _deployStaking();
        _deployAirdrop();
        _deployBridge();
        _deployOracle();
        _deployNFT();

        vm.stopBroadcast();
    }

    function _deployToken() internal {
        address[] memory minters = new address[](0);
        s_token = new DemoToken("DemoToken", "DMT", minters, s_admin);
    }

    function _deployStaking() internal {
        address[] memory minters = new address[](0);
        DemoToken rewardToken = new DemoToken("RewardToken", "RWT", minters, s_admin);
        s_staker = new Staker(s_token, rewardToken, s_admin);
        // The staker must be a minter to burn stakes and mint stake/rewards.
        s_token.changeMinter(address(s_staker), true);
        rewardToken.changeMinter(address(s_staker), true);
    }

    function _deployAirdrop() internal {
        // Single-recipient tree for the deployer so an empty Merkle proof is valid.
        bytes32 merkleRoot = keccak256(abi.encodePacked(s_admin, REWARD));
        s_airdrop = new AirdropClaim(merkleRoot, AIRDROP_DEADLINE);
        s_airdrop.setAirdropToken(s_token);
    }

    function _deployBridge() internal {
        s_bridge = new IBC_Bridge("IBC_DEMO", "0.0.1", s_admin);
        s_bridge.setToken(s_token);
        s_bridge.setMinter(s_admin);
        s_token.changeMinter(address(s_bridge), true);
        s_bridge.registerDomain("IBC_DEMO", "0.0.1", 1337, s_admin);
    }

    function _deployOracle() internal {
        MockLinkToken link = new MockLinkToken();
        VRFCoordinatorV2Mock coordinator = new VRFCoordinatorV2Mock(0.1 ether, 1 gwei);
        s_flipper = new CoinFlipper(address(coordinator), bytes32(0), LinkTokenInterface(address(link)), s_token);
        link.setBalance(address(s_flipper), 1000 ether);
        s_token.changeMinter(address(s_flipper), true);
        coordinator.fundSubscription(s_flipper.s_subscriptionId(), 1000 ether);
    }

    function _deployNFT() internal {
        FamiliarLogic logic = new FamiliarLogic();
        FamiliarAdmin adminImpl = new FamiliarAdmin();
        FamiliarIMX imx = new FamiliarIMX();

        address imxRole = vm.addr(vm.envOr("IMX_PRIVATE_KEY", s_adminPk + 1));
        address[] memory routing = new address[](4);
        routing[0] = s_admin;
        routing[1] = address(adminImpl);
        routing[2] = imxRole;
        routing[3] = address(imx);

        s_proxy = new FamiliarProxy(routing);

        bytes[] memory initData = new bytes[](4);
        initData[0] = "1.0"; // Version
        initData[1] = "Familiar"; // Name
        initData[2] = "FAM"; // Symbol
        initData[3] = "https://picsum.photos/"; // RootURI
        s_proxy.upgradeInit(IERC165(address(logic)), initData);
    }
}
