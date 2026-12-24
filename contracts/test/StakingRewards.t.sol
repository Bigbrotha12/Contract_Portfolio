// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {RewardToken} from "../src/token/RewardToken.sol";
import {StakingRewards} from "../src/staking/StakingRewards.sol";

contract StakingRewardsTest is Test {
    uint256 internal constant REWARD = 1_000 ether;
    uint256 internal constant DURATION = 1_000;

    IERC20 internal stakeToken;
    IERC20 internal rewardToken;
    StakingRewards internal staking;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");
    uint256 internal start;

    function setUp() public {
        stakeToken = new RewardToken(address(this), 1e30);
        rewardToken = new RewardToken(address(this), 1e30);
        staking = new StakingRewards(stakeToken, rewardToken, address(this));
        rewardToken.approve(address(staking), type(uint256).max);
        for (uint256 i = 0; i < 2; i++) {
            address user = i == 0 ? alice : bob;
            assertTrue(stakeToken.transfer(user, 1e27));
            vm.prank(user);
            stakeToken.approve(address(staking), type(uint256).max);
        }
        start = vm.getBlockTimestamp();
    }

    function _stake(address _user, uint256 _amount) internal {
        vm.prank(_user);
        staking.stake(_amount);
    }

    function test_RevertWhen_TokensAreTheSame() public {
        vm.expectRevert(StakingRewards.StakingRewards__SameToken.selector);
        new StakingRewards(stakeToken, stakeToken, address(this));
    }

    function test_StartProgramEscrowsReward() public {
        staking.startProgram(REWARD, DURATION);
        assertEq(rewardToken.balanceOf(address(staking)), REWARD);
        assertEq(staking.s_rewardRate(), 1 ether);
        assertEq(staking.s_finishAt(), start + DURATION);
    }

    function test_RevertWhen_ProgramIsInvalid() public {
        vm.expectRevert(StakingRewards.StakingRewards__ZeroAmount.selector);
        staking.startProgram(REWARD, 0);
        vm.expectRevert(StakingRewards.StakingRewards__RewardTooSmall.selector);
        staking.startProgram(DURATION - 1, DURATION);

        staking.startProgram(REWARD, DURATION);
        vm.expectRevert(abi.encodeWithSelector(StakingRewards.StakingRewards__ProgramActive.selector, start + DURATION));
        staking.startProgram(REWARD, DURATION);
    }

    function test_RevertWhen_NonOwnerStartsProgram() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        staking.startProgram(REWARD, DURATION);
    }

    function test_RewardsSplitByAmountAndTime() public {
        staking.startProgram(REWARD, DURATION);
        _stake(alice, 100 ether);
        vm.warp(start + 500);
        _stake(bob, 300 ether);
        vm.warp(start + DURATION + 1 days);

        assertEq(staking.earned(alice), 625 ether);
        assertEq(staking.earned(bob), 375 ether);

        vm.prank(alice);
        staking.claimReward();
        assertEq(rewardToken.balanceOf(alice), 625 ether);
        assertEq(staking.earned(alice), 0);
    }

    function test_WithdrawKeepsRewards() public {
        staking.startProgram(REWARD, DURATION);
        _stake(alice, 100 ether);
        vm.warp(start + 100);

        vm.startPrank(alice);
        staking.withdraw(100 ether);
        assertEq(stakeToken.balanceOf(alice), 1e27);
        vm.warp(start + 200);
        assertEq(staking.earned(alice), 100 ether);
        staking.claimReward();
        assertEq(rewardToken.balanceOf(alice), 100 ether);
        staking.claimReward();
        assertEq(rewardToken.balanceOf(alice), 100 ether);
    }

    function test_SecondProgramDoesNotPayForTheGap() public {
        staking.startProgram(REWARD, DURATION);
        _stake(alice, 1 ether);
        vm.warp(start + 5 * DURATION);
        staking.startProgram(REWARD, DURATION);
        assertEq(staking.earned(alice), REWARD);
        vm.warp(start + 6 * DURATION);
        assertEq(staking.earned(alice), 2 * REWARD);
    }

    function test_IdleRewardsRollIntoTheNextProgram() public {
        staking.startProgram(REWARD, DURATION);
        vm.warp(start + 500);
        _stake(alice, 1 ether);
        vm.warp(start + DURATION);
        assertEq(staking.earned(alice), 500 ether);
        assertEq(staking.s_idleRewards(), 500 ether);

        staking.startProgram(0, DURATION);
        assertEq(staking.s_idleRewards(), 0);
        vm.warp(start + 2 * DURATION);
        assertEq(staking.earned(alice), REWARD);
        vm.prank(alice);
        staking.claimReward();
        assertEq(rewardToken.balanceOf(address(staking)), 0);
    }

    function test_RevertWhen_AmountIsInvalid() public {
        vm.startPrank(alice);
        vm.expectRevert(StakingRewards.StakingRewards__ZeroAmount.selector);
        staking.stake(0);
        vm.expectRevert(StakingRewards.StakingRewards__ZeroAmount.selector);
        staking.withdraw(0);
        staking.stake(5);
        vm.expectRevert(abi.encodeWithSelector(StakingRewards.StakingRewards__InsufficientStake.selector, 5, 6));
        staking.withdraw(6);
    }

    function testFuzz_PayoutsNeverExceedReward(
        uint256 _a,
        uint256 _b,
        uint256 _reward,
        uint256 _duration,
        uint256 _join
    ) public {
        _a = bound(_a, 1, 1e27);
        _b = bound(_b, 1, 1e27);
        _duration = bound(_duration, 1, 5 * 365 days);
        _reward = bound(_reward, _duration, 1e27);
        _join = bound(_join, 0, _duration);

        staking.startProgram(_reward, _duration);
        _stake(alice, _a);
        vm.warp(start + _join);
        _stake(bob, _b);
        vm.warp(start + _duration);

        vm.prank(alice);
        staking.claimReward();
        vm.prank(bob);
        staking.claimReward();
        assertLe(rewardToken.balanceOf(alice) + rewardToken.balanceOf(bob), _reward);
    }
}
