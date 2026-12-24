// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {DemoToken} from "../src/token/DemoToken.sol";
import {TokenBridge} from "../src/bridge/TokenBridge.sol";

contract TokenBridgeTest is Test {
    uint256 internal constant REMOTE_CHAIN = 999;

    DemoToken internal token;
    TokenBridge internal bridge;
    address internal remote = makeAddr("remote");
    address internal alice = makeAddr("alice");
    address internal attester;
    uint256 internal attesterKey;

    event Sent(
        uint256 indexed destinationChainId,
        uint256 indexed nonce,
        address indexed sender,
        address destinationBridge,
        address recipient,
        uint256 amount
    );

    function setUp() public {
        (attester, attesterKey) = makeAddrAndKey("attester");
        token = new DemoToken("Demo", "DEMO", address(this));
        bridge = new TokenBridge(token, attester, address(this));
        token.setMinter(address(bridge), true);
        bridge.setRemote(REMOTE_CHAIN, remote);
    }

    function _sign(uint256 _key, uint256 _nonce, address _to, uint256 _amount) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(_key, bridge.hashTransfer(REMOTE_CHAIN, remote, _nonce, _to, _amount));
        return abi.encodePacked(r, s, v);
    }

    function _deliver(uint256 _nonce, address _to, uint256 _amount) internal {
        bridge.deliver(REMOTE_CHAIN, _nonce, _to, _amount, _sign(attesterKey, _nonce, _to, _amount));
    }

    function testFuzz_SendBurnsAndEmits(uint256 _amount) public {
        _amount = bound(_amount, 1, token.FAUCET_AMOUNT());
        vm.startPrank(alice);
        token.faucet();
        token.approve(address(bridge), _amount);
        vm.expectEmit(address(bridge));
        emit Sent(REMOTE_CHAIN, 0, alice, remote, alice, _amount);
        assertEq(bridge.send(REMOTE_CHAIN, alice, _amount), 0);
        assertEq(token.totalSupply(), token.FAUCET_AMOUNT() - _amount);
        assertEq(bridge.s_nextNonce(REMOTE_CHAIN), 1);
    }

    function test_RevertWhen_SendIsInvalid() public {
        uint256 max = bridge.MAX_TRANSFER();
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__UnknownChain.selector, 5));
        bridge.send(5, alice, 1);
        vm.expectRevert(TokenBridge.TokenBridge__ZeroAddress.selector);
        bridge.send(REMOTE_CHAIN, address(0), 1);
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__InvalidAmount.selector, 0));
        bridge.send(REMOTE_CHAIN, alice, 0);
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__InvalidAmount.selector, max + 1));
        bridge.send(REMOTE_CHAIN, alice, max + 1);
    }

    function test_DeliversInAnyOrderButOnlyOnce() public {
        _deliver(3, alice, 10);
        _deliver(1, alice, 20);
        assertEq(token.balanceOf(alice), 30);

        bytes memory signature = _sign(attesterKey, 3, alice, 10);
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__AlreadyDelivered.selector, REMOTE_CHAIN, 3));
        bridge.deliver(REMOTE_CHAIN, 3, alice, 10, signature);
    }

    function testFuzz_RevertWhen_MessageIsAltered(uint256 _nonce, address _to, uint256 _amount) public {
        vm.assume(_nonce != 0 || _to != alice || _amount != 10);
        bytes memory signature = _sign(attesterKey, 0, alice, 10);
        vm.expectRevert(TokenBridge.TokenBridge__InvalidSignature.selector);
        bridge.deliver(REMOTE_CHAIN, _nonce, _to, _amount, signature);
    }

    function test_RevertWhen_SignerIsNotAttester() public {
        (, uint256 otherKey) = makeAddrAndKey("other");
        bytes memory signature = _sign(otherKey, 0, alice, 10);
        vm.expectRevert(TokenBridge.TokenBridge__InvalidSignature.selector);
        bridge.deliver(REMOTE_CHAIN, 0, alice, 10, signature);

        vm.expectRevert(abi.encodeWithSelector(ECDSA.ECDSAInvalidSignatureLength.selector, 0));
        bridge.deliver(REMOTE_CHAIN, 0, alice, 10, "");
    }

    function test_RevertWhen_SourceChainIsNotRegistered() public {
        bytes memory signature = _sign(attesterKey, 0, alice, 10);
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__UnknownChain.selector, 5));
        bridge.deliver(5, 0, alice, 10, signature);
    }

    function test_RevertWhen_SignatureIsForAnotherBridge() public {
        TokenBridge other = new TokenBridge(token, attester, address(this));
        other.setRemote(REMOTE_CHAIN, remote);
        bytes memory signature = _sign(attesterKey, 0, alice, 10);
        vm.expectRevert(TokenBridge.TokenBridge__InvalidSignature.selector);
        other.deliver(REMOTE_CHAIN, 0, alice, 10, signature);
    }

    function test_ReplacedRemoteStartsFreshNoncesAndVoidsOldMessages() public {
        _deliver(0, alice, 10);
        bytes memory stale = _sign(attesterKey, 1, alice, 10);
        remote = makeAddr("remote2");
        bridge.setRemote(REMOTE_CHAIN, remote);

        vm.expectRevert(TokenBridge.TokenBridge__InvalidSignature.selector);
        bridge.deliver(REMOTE_CHAIN, 1, alice, 10, stale);
        _deliver(0, alice, 10);
        assertEq(token.balanceOf(alice), 20);
    }

    function test_DailyLimitCapsMintingAndResets() public {
        uint256 limit = bridge.DAILY_LIMIT();
        _deliver(0, alice, limit);
        bytes memory signature = _sign(attesterKey, 1, alice, 1);
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__DailyLimitExceeded.selector, 0, 1));
        bridge.deliver(REMOTE_CHAIN, 1, alice, 1, signature);

        vm.warp(vm.getBlockTimestamp() + 1 days);
        bridge.deliver(REMOTE_CHAIN, 1, alice, 1, signature);
        assertEq(token.balanceOf(alice), limit + 1);
    }

    function test_AttesterRotation() public {
        bytes memory old = _sign(attesterKey, 0, alice, 10);
        (attester, attesterKey) = makeAddrAndKey("attester2");
        bridge.setAttester(attester);

        vm.expectRevert(TokenBridge.TokenBridge__InvalidSignature.selector);
        bridge.deliver(REMOTE_CHAIN, 0, alice, 10, old);
        _deliver(0, alice, 10);
    }

    function test_ForgedDeliveryCannotBlockTheRealTransfer() public {
        _deliver(0, makeAddr("thief"), 1);
        (attester, attesterKey) = makeAddrAndKey("attester2");
        bridge.setAttester(attester);
        _deliver(0, alice, 10);
        assertEq(token.balanceOf(alice), 10);
    }

    function test_PauseStopsBothDirections() public {
        bridge.pause();
        vm.expectRevert(Pausable.EnforcedPause.selector);
        bridge.send(REMOTE_CHAIN, alice, 1);
        vm.expectRevert(Pausable.EnforcedPause.selector);
        bridge.deliver(REMOTE_CHAIN, 0, alice, 1, "");
        bridge.unpause();
        _deliver(0, alice, 1);
    }

    function test_RevertWhen_ConfigurationIsInvalid() public {
        vm.expectRevert(TokenBridge.TokenBridge__ZeroAddress.selector);
        bridge.setAttester(address(0));
        vm.expectRevert(TokenBridge.TokenBridge__ZeroAddress.selector);
        new TokenBridge(token, address(0), address(this));
        vm.expectRevert(abi.encodeWithSelector(TokenBridge.TokenBridge__UnknownChain.selector, block.chainid));
        bridge.setRemote(block.chainid, remote);
    }

    function testFuzz_AdminFunctionsAreOwnerOnly(address _caller) public {
        vm.assume(_caller != address(this));
        bytes memory err = abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, _caller);
        vm.startPrank(_caller);
        vm.expectRevert(err);
        bridge.setRemote(1, _caller);
        vm.expectRevert(err);
        bridge.setAttester(_caller);
        vm.expectRevert(err);
        bridge.pause();
        vm.expectRevert(err);
        bridge.unpause();
    }
}
