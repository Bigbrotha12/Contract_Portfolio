// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Script} from "forge-std/Script.sol";
import {VmSafe} from "forge-std/Vm.sol";
import {DemoToken} from "../src/token/DemoToken.sol";
import {RewardToken} from "../src/token/RewardToken.sol";
import {StakingRewards} from "../src/staking/StakingRewards.sol";
import {MerkleAirdrop} from "../src/airdrop/MerkleAirdrop.sol";
import {TokenBridge} from "../src/bridge/TokenBridge.sol";
import {CoinFlip} from "../src/oracle/CoinFlip.sol";
import {FamiliarV1} from "../src/nft/FamiliarV1.sol";
import {FamiliarV2} from "../src/nft/FamiliarV2.sol";
import {FamiliarFactory} from "../src/nft/FamiliarFactory.sol";
import {MockVRFWrapper} from "../test/mocks/MockVRFWrapper.sol";

/// @notice Deploys the portfolio. Run it once on the main chain and once on the bridge's other chain.
/// @dev CREATE2 gives the token and bridge the same address on both chains, so each bridge can register its
/// @dev counterpart without a second transaction round. Both runs must use the same deployer, ATTESTER and SALT.
/// @dev Environment: ATTESTER (address, required), SALT (string, change it to deploy a fresh set).
contract Deploy is Script {
    error Deploy__UnsupportedChain(uint256 chainId);
    error Deploy__CreationFailed();

    uint256 internal constant BASE_SEPOLIA = 84532;
    uint256 internal constant SEPOLIA = 11155111;
    uint256 internal constant LOCAL_MAIN = 31337;
    uint256 internal constant LOCAL_REMOTE = 31338;

    address internal constant BASE_SEPOLIA_VRF_WRAPPER = 0x7a1BaC17Ccc5b313516C5E16fb24f7659aA5ebed;

    uint256 internal constant BANKROLL = 1_000_000 ether;
    uint256 internal constant REWARD = 10_000_000 ether;
    uint256 internal constant REWARD_DURATION = 5 * 365 days;

    string internal constant JSON = "deployment";

    bytes32 internal s_salt;

    function run() external {
        string memory json = deploy();
        if (vm.isContext(VmSafe.ForgeContext.ScriptBroadcast)) {
            vm.writeJson(json, string.concat("deployments/", vm.toString(block.chainid), ".json"));
        }
    }

    /// @dev Safe to run again: contracts that already exist are reused and finished setup steps are skipped.
    function deploy() public returns (string memory json) {
        (bool isMain, uint256 remoteChain) = _role();
        address attester = vm.envAddress("ATTESTER");
        s_salt = keccak256(bytes(vm.envOr("SALT", string("portfolio-1"))));

        vm.startBroadcast();
        (, address owner,) = vm.readCallers();

        DemoToken token = DemoToken(_create(type(DemoToken).creationCode, abi.encode("Portfolio Demo", "DEMO", owner)));
        TokenBridge bridge = TokenBridge(_create(type(TokenBridge).creationCode, abi.encode(token, attester, owner)));
        if (!token.s_minters(address(bridge))) token.setMinter(address(bridge), true);
        if (bridge.s_remotes(remoteChain) == address(0)) bridge.setRemote(remoteChain, address(bridge));

        vm.serializeUint(JSON, "block", block.number);
        vm.serializeAddress(JSON, "DemoToken", address(token));
        json = vm.serializeAddress(JSON, "TokenBridge", address(bridge));
        if (isMain) json = _deployMain(token, owner);
        vm.stopBroadcast();
    }

    function _deployMain(DemoToken _token, address _owner) internal returns (string memory json) {
        RewardToken reward = RewardToken(_create(type(RewardToken).creationCode, abi.encode(_owner, REWARD)));
        StakingRewards staking =
            StakingRewards(_create(type(StakingRewards).creationCode, abi.encode(_token, reward, _owner)));
        if (staking.s_finishAt() == 0) {
            reward.approve(address(staking), REWARD);
            staking.startProgram(REWARD, REWARD_DURATION);
        }

        address airdrop = _create(type(MerkleAirdrop).creationCode, abi.encode(_token));

        address vrf = BASE_SEPOLIA_VRF_WRAPPER;
        if (block.chainid == LOCAL_MAIN) {
            vrf = _create(type(MockVRFWrapper).creationCode, "");
            vm.serializeAddress(JSON, "MockVRFWrapper", vrf);
        }
        address coinFlip = _create(type(CoinFlip).creationCode, abi.encode(_token, vrf));
        if (_token.balanceOf(coinFlip) < BANKROLL / 2) {
            _token.setMinter(_owner, true);
            _token.mint(coinFlip, BANKROLL);
        }
        if (_token.s_minters(_owner)) _token.setMinter(_owner, false);

        address v1 = _create(type(FamiliarV1).creationCode, "");
        address v2 = _create(type(FamiliarV2).creationCode, "");
        address factory = _create(type(FamiliarFactory).creationCode, abi.encode(v1, v2));

        vm.serializeAddress(JSON, "RewardToken", address(reward));
        vm.serializeAddress(JSON, "StakingRewards", address(staking));
        vm.serializeAddress(JSON, "MerkleAirdrop", airdrop);
        vm.serializeAddress(JSON, "CoinFlip", coinFlip);
        json = vm.serializeAddress(JSON, "FamiliarFactory", factory);
    }

    function _create(bytes memory _code, bytes memory _args) internal returns (address deployed) {
        bytes memory initCode = bytes.concat(_code, _args);
        deployed = vm.computeCreate2Address(s_salt, keccak256(initCode), CREATE2_FACTORY);
        if (deployed.code.length > 0) return deployed;
        (bool success,) = CREATE2_FACTORY.call(bytes.concat(s_salt, initCode));
        if (!success || deployed.code.length == 0) revert Deploy__CreationFailed();
    }

    function _role() internal view returns (bool isMain, uint256 remoteChain) {
        if (block.chainid == BASE_SEPOLIA) return (true, SEPOLIA);
        if (block.chainid == SEPOLIA) return (false, BASE_SEPOLIA);
        if (block.chainid == LOCAL_MAIN) return (true, LOCAL_REMOTE);
        if (block.chainid == LOCAL_REMOTE) return (false, LOCAL_MAIN);
        revert Deploy__UnsupportedChain(block.chainid);
    }
}
