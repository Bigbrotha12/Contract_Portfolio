// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {DemoToken} from "../src/token/DemoToken.sol";
import {RewardToken} from "../src/token/RewardToken.sol";

contract DemoTokenTest is Test {
    DemoToken internal token;
    address internal minter = makeAddr("minter");
    address internal alice = makeAddr("alice");

    event MinterChanged(address indexed minter, bool allowed);

    function setUp() public {
        token = new DemoToken("Demo", "DEMO", address(this));
        token.setMinter(minter, true);
    }

    function test_Metadata() public view {
        assertEq(token.name(), "Demo");
        assertEq(token.symbol(), "DEMO");
        assertEq(token.owner(), address(this));
        assertEq(token.totalSupply(), 0);
    }

    function testFuzz_FaucetMintsOncePerCooldown(address _user, uint256 _wait) public {
        vm.assume(_user != address(0));
        _wait = bound(_wait, 0, token.FAUCET_COOLDOWN() - 1);
        uint256 start = vm.getBlockTimestamp();

        vm.startPrank(_user);
        token.faucet();
        assertEq(token.balanceOf(_user), token.FAUCET_AMOUNT());

        uint256 availableAt = start + token.FAUCET_COOLDOWN();
        vm.warp(start + _wait);
        vm.expectRevert(abi.encodeWithSelector(DemoToken.DemoToken__FaucetCooldown.selector, availableAt));
        token.faucet();

        vm.warp(availableAt);
        token.faucet();
        assertEq(token.balanceOf(_user), 2 * token.FAUCET_AMOUNT());
    }

    function testFuzz_OnlyMintersMint(address _caller, uint256 _amount) public {
        vm.assume(_caller != minter);
        vm.prank(_caller);
        vm.expectRevert(abi.encodeWithSelector(DemoToken.DemoToken__NotMinter.selector, _caller));
        token.mint(alice, _amount);

        vm.prank(minter);
        token.mint(alice, _amount);
        assertEq(token.balanceOf(alice), _amount);
    }

    function test_MinterCanBeRevoked() public {
        vm.expectEmit();
        emit MinterChanged(minter, false);
        token.setMinter(minter, false);

        vm.prank(minter);
        vm.expectRevert(abi.encodeWithSelector(DemoToken.DemoToken__NotMinter.selector, minter));
        token.mint(alice, 1);
    }

    function testFuzz_OnlyOwnerSetsMinters(address _caller) public {
        vm.assume(_caller != address(this));
        vm.prank(_caller);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, _caller));
        token.setMinter(_caller, true);
    }

    function test_MinterCannotBurnWithoutAllowance() public {
        vm.startPrank(minter);
        token.mint(alice, 10);
        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientAllowance.selector, minter, 0, 10));
        token.burnFrom(alice, 10);
    }

    function test_RewardTokenSupplyIsFixed() public {
        RewardToken reward = new RewardToken(alice, 1_000);
        assertEq(reward.totalSupply(), 1_000);
        assertEq(reward.balanceOf(alice), 1_000);
    }
}
