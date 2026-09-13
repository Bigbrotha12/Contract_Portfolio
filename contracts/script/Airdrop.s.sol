// SPDX-License-Identifier: MIT

pragma solidity 0.8.20;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {Script} from "forge-std/Script.sol";
import {AirdropClaim} from "./../src/airdrop/AirdropClaim.sol";
import {MerkleTreeUtils} from "./MerkleTreeUtils.s.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                               CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

contract AirdropScript is Script {
    using MerkleTreeUtils for bytes32[];

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                            STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    bytes32 public s_merkleRoot;
    address public s_tokenAddress;
    uint256 public s_deadline;

    // Mock data
    address public USER_1 = makeAddr("USER_1");
    address public USER_2 = makeAddr("USER_2");
    address public USER_3 = makeAddr("USER_3");
    address public USER_4 = makeAddr("USER_4");
    address public USER_5 = makeAddr("USER_5");
    uint256 constant REWARD = 10 ether;
    uint256 constant AIRDROP_DEADLINE = 1000;
    address[] public s_recipients;
    uint256[] public s_amounts;
    bytes32[] public s_leaves;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    function setUp() public {
        // User mock data
        s_recipients = [USER_1, USER_2, USER_3, USER_4, USER_5];
        s_amounts = [REWARD, REWARD, REWARD, REWARD, REWARD];
        s_deadline = AIRDROP_DEADLINE;

        // Calculate merkle root
        s_leaves = MerkleTreeUtils.createLeaves(s_recipients, s_amounts);
        s_merkleRoot = s_leaves.computeMerkleRoot()[0];
    }

    /// @notice Deploys the airdrop contract with the configured merkle root and deadline.
    /// @dev The token must be registered after deployment with `setAirdropToken` and funded
    /// @dev via `depositERC20` before users can claim.
    function run() public returns (AirdropClaim airdrop) {
        // setUp may or may not be invoked by forge script; guarantee state here.
        setUp();

        vm.startBroadcast();

        airdrop = new AirdropClaim(s_merkleRoot, s_deadline);

        vm.stopBroadcast();
    }
}

