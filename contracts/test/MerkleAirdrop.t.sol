// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {RewardToken} from "../src/token/RewardToken.sol";
import {MerkleAirdrop} from "../src/airdrop/MerkleAirdrop.sol";

contract MerkleAirdropTest is Test {
    RewardToken internal token;
    MerkleAirdrop internal airdrop;
    address internal sponsor = makeAddr("sponsor");
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        token = new RewardToken(sponsor, 1e30);
        airdrop = new MerkleAirdrop(token);
        vm.prank(sponsor);
        token.approve(address(airdrop), type(uint256).max);
    }

    function _leaf(address _account, uint256 _amount) internal pure returns (bytes32) {
        return keccak256(bytes.concat(keccak256(abi.encode(_account, _amount))));
    }

    function _pair(bytes32 _a, bytes32 _b) internal pure returns (bytes32) {
        return _a < _b ? keccak256(abi.encode(_a, _b)) : keccak256(abi.encode(_b, _a));
    }

    function _proof(bytes32 _sibling) internal pure returns (bytes32[] memory proof) {
        proof = new bytes32[](1);
        proof[0] = _sibling;
    }

    function _create(uint256 _a, uint256 _b, uint256 _funding) internal returns (uint256 id) {
        bytes32 root = _pair(_leaf(alice, _a), _leaf(bob, _b));
        vm.prank(sponsor);
        id = airdrop.createCampaign(root, _funding, 1 days);
    }

    function _remaining(uint256 _id) internal view returns (uint256 remaining) {
        (,,, remaining) = airdrop.s_campaigns(_id);
    }

    function testFuzz_BothRecipientsClaim(uint256 _a, uint256 _b) public {
        _a = bound(_a, 0, 1e28);
        _b = bound(_b, 1, 1e28);
        uint256 id = _create(_a, _b, _a + _b);

        airdrop.claim(id, alice, _a, _proof(_leaf(bob, _b)));
        airdrop.claim(id, bob, _b, _proof(_leaf(alice, _a)));

        assertEq(token.balanceOf(alice), _a);
        assertEq(token.balanceOf(bob), _b);
        assertEq(_remaining(id), 0);
        assertTrue(airdrop.s_claimed(id, alice));
    }

    /// @dev Root generated with OpenZeppelin's StandardMerkleTree in JavaScript.
    function test_MatchesStandardMerkleTree() public pure {
        bytes32 root = _pair(
            _leaf(0x1111111111111111111111111111111111111111, 1), _leaf(0x2222222222222222222222222222222222222222, 2)
        );
        assertEq(root, 0xc483bd7f540edcc7b3ce5bbbed3993990bfa99995b9af85ba26fd87ae82073db);
    }

    function test_RevertWhen_ClaimedTwice() public {
        uint256 id = _create(1, 2, 10);
        bytes32[] memory proof = _proof(_leaf(bob, 2));
        airdrop.claim(id, alice, 1, proof);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__AlreadyClaimed.selector, alice));
        airdrop.claim(id, alice, 1, proof);
    }

    function testFuzz_RevertWhen_ProofIsInvalid(address _account, uint256 _amount) public {
        vm.assume(_account != alice || _amount != 1);
        uint256 id = _create(1, 2, 3);
        vm.expectRevert(MerkleAirdrop.MerkleAirdrop__InvalidProof.selector);
        airdrop.claim(id, _account, _amount, _proof(_leaf(bob, 2)));
    }

    function test_CampaignsCannotSpendEachOthersFunds() public {
        _create(1, 2, 100);
        uint256 id = _create(5, 2, 4);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__InsufficientFunding.selector, 4, 5));
        airdrop.claim(id, alice, 5, _proof(_leaf(bob, 2)));
    }

    function test_RevertWhen_CampaignIsUnknown() public {
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__UnknownCampaign.selector, 7));
        airdrop.claim(7, alice, 1, new bytes32[](0));
    }

    function test_ClaimAndReclaimWindowsDoNotOverlap() public {
        uint256 id = _create(1, 2, 3);
        uint256 deadline = vm.getBlockTimestamp() + 1 days;

        vm.warp(deadline - 1);
        vm.prank(sponsor);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__StillActive.selector, deadline));
        airdrop.reclaim(id);
        airdrop.claim(id, alice, 1, _proof(_leaf(bob, 2)));

        vm.warp(deadline);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__Expired.selector, deadline));
        airdrop.claim(id, bob, 2, _proof(_leaf(alice, 1)));

        uint256 before = token.balanceOf(sponsor);
        vm.prank(sponsor);
        airdrop.reclaim(id);
        assertEq(token.balanceOf(sponsor) - before, 2);

        vm.prank(sponsor);
        airdrop.reclaim(id);
        assertEq(token.balanceOf(sponsor) - before, 2);
    }

    function test_RevertWhen_NonSponsorReclaims() public {
        uint256 id = _create(1, 2, 3);
        vm.warp(vm.getBlockTimestamp() + 2 days);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__NotSponsor.selector, alice));
        airdrop.reclaim(id);
    }

    function test_RevertWhen_CampaignIsInvalid() public {
        vm.startPrank(sponsor);
        vm.expectRevert(MerkleAirdrop.MerkleAirdrop__InvalidRoot.selector);
        airdrop.createCampaign(bytes32(0), 1, 1 days);
        vm.expectRevert(MerkleAirdrop.MerkleAirdrop__ZeroFunding.selector);
        airdrop.createCampaign(bytes32(uint256(1)), 0, 1 days);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__InvalidDuration.selector, 1 minutes));
        airdrop.createCampaign(bytes32(uint256(1)), 1, 1 minutes);
        vm.expectRevert(abi.encodeWithSelector(MerkleAirdrop.MerkleAirdrop__InvalidDuration.selector, 366 days));
        airdrop.createCampaign(bytes32(uint256(1)), 1, 366 days);
    }
}
