// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {VRFV2PlusWrapperConsumerBase} from "@chainlink/contracts/src/v0.8/vrf/dev/VRFV2PlusWrapperConsumerBase.sol";
import {Address} from "@openzeppelin/contracts/utils/Address.sol";
import {RewardToken} from "../src/token/RewardToken.sol";
import {CoinFlip} from "../src/oracle/CoinFlip.sol";
import {MockVRFWrapper} from "./mocks/MockVRFWrapper.sol";

contract CoinFlipTest is Test {
    uint256 internal constant BANKROLL = 1_000 ether;
    uint256 internal constant HEADS = 2;
    uint256 internal constant TAILS = 3;

    RewardToken internal token;
    MockVRFWrapper internal vrf;
    CoinFlip internal game;
    address internal alice = makeAddr("alice");
    uint256 internal fee;

    function setUp() public {
        token = new RewardToken(address(this), 1e30);
        vrf = new MockVRFWrapper();
        game = new CoinFlip(token, address(vrf));
        fee = vrf.PRICE();
        assertTrue(token.transfer(address(game), BANKROLL));
        assertTrue(token.transfer(alice, 100 ether));
        vm.deal(alice, 1 ether);
        vm.prank(alice);
        token.approve(address(game), type(uint256).max);
    }

    function _flip(bool _heads, uint256 _stake) internal returns (uint256) {
        vm.prank(alice);
        return game.flip{value: fee}(_heads, _stake);
    }

    function _status(uint256 _id) internal view returns (CoinFlip.Status status) {
        (,, status,,) = game.s_flips(_id);
    }

    function testFuzz_SettlesByParity(bool _heads, uint256 _stake, uint256 _word) public {
        _stake = bound(_stake, game.MIN_STAKE(), game.MAX_STAKE());
        uint256 id = _flip(_heads, _stake);
        assertEq(game.bankroll(), BANKROLL - _stake);
        assertEq(game.s_activeFlip(alice), id);

        assertTrue(vrf.fulfill(id, _word));

        bool won = (_word % 2 == 0) == _heads;
        assertEq(token.balanceOf(alice), won ? 100 ether + _stake : 100 ether - _stake);
        assertEq(game.bankroll(), won ? BANKROLL - _stake : BANKROLL + _stake);
        assertEq(uint8(_status(id)), uint8(won ? CoinFlip.Status.Won : CoinFlip.Status.Lost));
        assertEq(game.s_reserved(), 0);
        assertEq(game.s_activeFlip(alice), 0);
    }

    function test_ExcessFeeIsReturned() public {
        vm.prank(alice);
        game.flip{value: 0.5 ether}(true, 1 ether);
        assertEq(alice.balance, 1 ether - fee);
        assertEq(address(game).balance, 0);
    }

    function test_RevertWhen_FeeCannotBeReturned() public {
        assertTrue(token.approve(address(game), 1 ether));
        vm.expectRevert();
        game.flip{value: 1 ether}(true, 1 ether);
    }

    function test_RevertWhen_FeeIsTooLow() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__InsufficientFee.selector, fee - 1, fee));
        game.flip{value: fee - 1}(true, 1 ether);
    }

    function test_RevertWhen_StakeIsOutOfRange() public {
        uint256 tooLow = game.MIN_STAKE() - 1;
        uint256 tooHigh = game.MAX_STAKE() + 1;
        vm.startPrank(alice);
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__InvalidStake.selector, tooLow));
        game.flip{value: fee}(true, tooLow);
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__InvalidStake.selector, tooHigh));
        game.flip{value: fee}(true, tooHigh);
    }

    function test_RevertWhen_FlipIsPending() public {
        uint256 id = _flip(true, 1 ether);
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__FlipPending.selector, id));
        game.flip{value: fee}(true, 1 ether);
    }

    function test_RevertWhen_BankrollIsTooSmall() public {
        CoinFlip empty = new CoinFlip(token, address(vrf));
        vm.startPrank(alice);
        token.approve(address(empty), 1 ether);
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__InsufficientBankroll.selector, 0, 1 ether));
        empty.flip{value: fee}(true, 1 ether);
    }

    function test_RevertWhen_CallbackIsNotFromWrapper() public {
        uint256 id = _flip(true, 1 ether);
        vm.expectRevert(
            abi.encodeWithSelector(
                VRFV2PlusWrapperConsumerBase.OnlyVRFWrapperCanFulfill.selector, address(this), address(vrf)
            )
        );
        game.rawFulfillRandomWords(id, new uint256[](1));
    }

    function test_SecondCallbackIsIgnored() public {
        uint256 id = _flip(true, 1 ether);
        vrf.fulfill(id, HEADS);
        assertTrue(vrf.fulfill(id, HEADS));
        assertEq(token.balanceOf(alice), 101 ether);
    }

    function test_RefundOnlyAfterDelay() public {
        uint256 id = _flip(true, 10 ether);
        uint256 refundableAt = vm.getBlockTimestamp() + game.REFUND_DELAY();

        vm.warp(refundableAt - 1);
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__NotRefundable.selector, id));
        game.refund(id);

        vm.warp(refundableAt);
        game.refund(id);
        assertEq(token.balanceOf(alice), 100 ether);
        assertEq(game.bankroll(), BANKROLL);

        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__NotRefundable.selector, id));
        game.refund(id);

        assertTrue(vrf.fulfill(id, HEADS));
        assertEq(token.balanceOf(alice), 100 ether);
        assertEq(uint8(_status(id)), uint8(CoinFlip.Status.Refunded));
    }

    function test_RevertWhen_RefundingUnknownFlip() public {
        vm.expectRevert(abi.encodeWithSelector(CoinFlip.CoinFlip__NotRefundable.selector, 42));
        game.refund(42);
    }

    function test_CallbackFitsWellWithinGasLimit() public {
        uint256 id = _flip(false, 50 ether);
        uint256 before = gasleft();
        assertTrue(vrf.fulfill(id, TAILS));
        assertLt(before - gasleft(), game.CALLBACK_GAS_LIMIT() * 2 / 3);
    }
}
