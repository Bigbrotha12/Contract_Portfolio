// SPDX-License-Identifier: MIT

pragma solidity 0.8.20;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {Test} from "forge-std/Test.sol";
import {DemoToken} from "./../src/erc20/DemoToken.sol";
import {CoinFlipper} from "./../src/oracle/CoinFlipper.sol";
import {MockLinkToken as LinkToken} from "@chainlink/contracts/src/v0.8/mocks/MockLinkToken.sol";
import {LinkTokenInterface} from "@chainlink/contracts/src/v0.8/interfaces/LinkTokenInterface.sol";
import {VRFCoordinatorV2Mock as VRFCoordinatorMock} from "@chainlink/contracts/src/v0.8/mocks/VRFCoordinatorV2Mock.sol";
import {VRFCoordinatorV2Interface} from "@chainlink/contracts/src/v0.8/interfaces/VRFCoordinatorV2Interface.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                               CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

contract TestCoinFlipper is Test {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                            STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    DemoToken public s_token;
    CoinFlipper public s_flipper;
    VRFCoordinatorMock public s_mock;
    LinkTokenInterface public s_IlinkToken;
    address public s_admin = makeAddr("ADMIN");
    address public s_minter = makeAddr("MINTER");
    address public s_user = makeAddr("USER");
    bytes32 constant KEY_HASH = bytes32(0);
    uint96 constant BASE_FEE = 0.1 ether;
    uint96 constant GAS_PRICE = 1 gwei;
    uint256 public constant TOKEN_AMOUNT = 100 ether;
    uint256 public constant FAUCET_AMOUNT = 10 ether;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event BetPlaced(address indexed _from, uint256 _amount);
    event BetPaidOut(address indexed _to, uint256 _amount);
    event LogNewQuery(address indexed _player, uint256 _id);
    event RandomNumber(uint256 indexed _id, uint256 _result);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                MODIFIERS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    modifier OracleRegistration() {
        // register contract with oracle and fund the subscription via the mock coordinator.
        s_flipper.subscribe();
        s_mock.fundSubscription(s_flipper.s_subscriptionId(), uint96(TOKEN_AMOUNT));
        _;
    }

    modifier fund(address account) {
        vm.prank(account);
        s_token.faucet();
        _;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    function setUp() public {
        address[] memory minters = new address[](1);
        minters[0] = s_minter;

        LinkToken linkToken = new LinkToken();
        s_token = new DemoToken("DemoToken", "DMT", minters, s_admin);
        s_mock = new VRFCoordinatorMock(BASE_FEE, GAS_PRICE);
        s_IlinkToken = LinkTokenInterface(address(linkToken));

        s_flipper = new CoinFlipper(address(s_mock), KEY_HASH, s_IlinkToken, s_token);
        linkToken.setBalance(address(s_flipper), TOKEN_AMOUNT);

        // Flipper must be a token minter to burn bets and mint payouts.
        vm.prank(s_admin);
        s_token.changeMinter(address(s_flipper), true);
    }

    function testCorrectInitialization() public view {
        VRFCoordinatorV2Interface mock = s_flipper.i_coordinator();
        LinkTokenInterface link = s_flipper.i_link();
        bytes32 keyHash = s_flipper.i_keyHash();
        DemoToken token = s_flipper.s_token();

        assertEq(address(mock), address(s_mock));
        assertEq(address(link), address(s_IlinkToken));
        assertEq(keyHash, KEY_HASH);
        assertEq(address(token), address(s_token));
    }

    function testUserCanAddFunds() public fund(s_user) {
        vm.prank(s_user);
        vm.expectEmit(true, false, false, true);
        emit BetPlaced(s_user, FAUCET_AMOUNT);
        s_flipper.placeBet(FAUCET_AMOUNT);

        uint256 balance = s_flipper.getPlayerBalance(s_user);
        assertEq(balance, FAUCET_AMOUNT);
    }

    function testUserCanWithdrawFunds() public fund(s_user) {
        vm.prank(s_user);
        s_flipper.placeBet(FAUCET_AMOUNT);

        uint256 balance = s_token.balanceOf(s_user);
        assertEq(balance, 0);

        vm.prank(s_user);
        s_flipper.payOut();
        balance = s_token.balanceOf(s_user);
        assertEq(balance, FAUCET_AMOUNT);
    }

    function testUserCanInitiateCoinFlip() public fund(s_user) OracleRegistration {
        vm.startPrank(s_user);
        s_flipper.placeBet(FAUCET_AMOUNT);

        vm.expectEmit(true, false, false, true);
        emit LogNewQuery(s_user, 1);
        s_flipper.startCoinFlip();

        // Call mock oracle to fullfil request. Mock coordinator assigns ids starting at 1.
        s_mock.fulfillRandomWords(1, address(s_flipper));

        // After fulfillment the flip is resolved: the player either lost (0) or doubled their bet.
        uint256 outcome = s_flipper.getPlayerBalance(s_user);
        assertTrue(outcome == 0 || outcome == FAUCET_AMOUNT * 2);
    }

    function testRevertWithdrawBeforeCoinflipResult() public fund(s_user) OracleRegistration {
        vm.startPrank(s_user);
        s_flipper.placeBet(FAUCET_AMOUNT);

        s_flipper.startCoinFlip();

        // Should revert attempts to payout before result.
        vm.expectRevert();
        s_flipper.payOut();
    }

    function testUserCanWithdrawAfterCoinFlip() public fund(s_user) OracleRegistration {
        vm.startPrank(s_user);
        s_flipper.placeBet(FAUCET_AMOUNT);

        s_flipper.startCoinFlip();

        // Call mock oracle to fullfil request. Mock coordinator assigns ids starting at 1.
        s_mock.fulfillRandomWords(1, address(s_flipper));

        // Attempts to payout after result should succeed. Outcome amount is random,
        // but the player's balance is always cleared by the payout.
        s_flipper.payOut();
        assertEq(s_flipper.getPlayerBalance(s_user), 0);
    }
}
