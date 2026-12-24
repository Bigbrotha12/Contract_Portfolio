// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {Test} from "forge-std/Test.sol";
import {DemoToken} from "../../src/token/DemoToken.sol";
import {RewardToken} from "../../src/token/RewardToken.sol";
import {StakingRewards} from "../../src/staking/StakingRewards.sol";
import {MerkleAirdrop} from "../../src/airdrop/MerkleAirdrop.sol";
import {TokenBridge} from "../../src/bridge/TokenBridge.sol";
import {CoinFlip} from "../../src/oracle/CoinFlip.sol";
import {MockVRFWrapper} from "../mocks/MockVRFWrapper.sol";

/// @dev Drives every contract with valid random actions from a small set of users.
contract Handler is Test {
    uint256 internal constant ATTESTER_KEY = 0xA77E57;

    DemoToken public token;
    RewardToken public reward;
    StakingRewards public staking;
    MerkleAirdrop public airdrop;
    TokenBridge[2] public bridges;
    DemoToken public remoteToken;
    CoinFlip public game;
    MockVRFWrapper public vrf;

    address[4] public users;
    uint256 public sent;
    uint256 public delivered;
    uint256 public rewardFunded;
    uint256 public nonceDelivered;
    uint256[] internal s_amounts;

    constructor() {
        token = new DemoToken("Demo", "DEMO", address(this));
        remoteToken = new DemoToken("Demo", "DEMO", address(this));
        reward = new RewardToken(address(this), 1e30);
        staking = new StakingRewards(token, reward, address(this));
        airdrop = new MerkleAirdrop(token);
        vrf = new MockVRFWrapper();
        game = new CoinFlip(token, address(vrf));
        bridges[0] = new TokenBridge(token, vm.addr(ATTESTER_KEY), address(this));
        bridges[1] = new TokenBridge(remoteToken, vm.addr(ATTESTER_KEY), address(this));
        // Both ends live on one test chain, so each is registered under a made-up chain id.
        bridges[0].setRemote(1, address(bridges[1]));
        bridges[1].setRemote(2, address(bridges[0]));
        remoteToken.setMinter(address(bridges[1]), true);

        token.setMinter(address(this), true);
        token.mint(address(game), 500 ether);
        reward.approve(address(staking), type(uint256).max);
        for (uint256 i = 0; i < users.length; i++) {
            address user = address(uint160(0x1000 + i));
            users[i] = user;
            vm.deal(user, 1_000 ether);
            token.mint(user, 1_000 ether);
            vm.startPrank(user);
            token.approve(address(staking), type(uint256).max);
            token.approve(address(airdrop), type(uint256).max);
            token.approve(address(bridges[0]), type(uint256).max);
            token.approve(address(game), type(uint256).max);
            vm.stopPrank();
        }
    }

    function _user(uint256 _seed) internal view returns (address) {
        return users[_seed % users.length];
    }

    function startProgram(uint256 _reward, uint256 _duration) external {
        if (vm.getBlockTimestamp() < staking.s_finishAt()) return;
        _duration = bound(_duration, 1, 30 days);
        _reward = bound(_reward, _duration, 1e24);
        staking.startProgram(_reward, _duration);
        rewardFunded += _reward;
    }

    function stake(uint256 _seed, uint256 _amount) external {
        address user = _user(_seed);
        uint256 balance = token.balanceOf(user);
        if (balance == 0) return;
        vm.prank(user);
        staking.stake(bound(_amount, 1, balance));
    }

    function withdraw(uint256 _seed, uint256 _amount) external {
        address user = _user(_seed);
        uint256 staked = staking.s_staked(user);
        if (staked == 0) return;
        vm.prank(user);
        staking.withdraw(bound(_amount, 1, staked));
    }

    function claimReward(uint256 _seed) external {
        vm.prank(_user(_seed));
        staking.claimReward();
    }

    function createCampaign(uint256 _seed, uint256 _amount) external {
        address user = _user(_seed);
        uint256 balance = token.balanceOf(user);
        if (balance == 0) return;
        _amount = bound(_amount, 1, balance);
        bytes32 root = keccak256(bytes.concat(keccak256(abi.encode(user, _amount))));
        vm.prank(user);
        airdrop.createCampaign(root, _amount, 1 days);
        s_amounts.push(_amount);
    }

    function claimOrReclaim(uint256 _seed) external {
        uint256 count = airdrop.s_campaignCount();
        if (count == 0) return;
        uint256 id = 1 + _seed % count;
        (address sponsor, uint64 deadline,, uint256 remaining) = airdrop.s_campaigns(id);
        if (remaining == 0) return;
        if (vm.getBlockTimestamp() < deadline) {
            airdrop.claim(id, sponsor, s_amounts[id - 1], new bytes32[](0));
        } else {
            vm.prank(sponsor);
            airdrop.reclaim(id);
        }
    }

    function flip(uint256 _seed, uint256 _amount, bool _heads) external {
        address user = _user(_seed);
        uint256 max = _min(_min(token.balanceOf(user), game.bankroll()), game.MAX_STAKE());
        if (max < game.MIN_STAKE() || game.s_activeFlip(user) != 0) return;
        uint256 fee = vrf.PRICE();
        _amount = bound(_amount, game.MIN_STAKE(), max);
        vm.prank(user);
        game.flip{value: fee}(_heads, _amount);
    }

    function settleOrRefund(uint256 _seed, uint256 _word) external {
        uint256 id = game.s_activeFlip(_user(_seed));
        if (id == 0) return;
        (, uint64 placedAt,,,) = game.s_flips(id);
        if (vm.getBlockTimestamp() >= placedAt + game.REFUND_DELAY()) game.refund(id);
        assertTrue(vrf.fulfill(id, _word));
    }

    function bridgeSend(uint256 _seed, uint256 _amount) external {
        address user = _user(_seed);
        uint256 max = _min(token.balanceOf(user), bridges[0].MAX_TRANSFER());
        if (max == 0) return;
        _amount = bound(_amount, 1, max);
        vm.prank(user);
        bridges[0].send(1, user, _amount);
        sent += _amount;

        uint256 nonce = nonceDelivered++;
        (uint8 v, bytes32 r, bytes32 s) =
            vm.sign(ATTESTER_KEY, bridges[1].hashTransfer(2, address(bridges[0]), nonce, user, _amount));
        bridges[1].deliver(2, nonce, user, _amount, abi.encodePacked(r, s, v));
        delivered += _amount;
    }

    function warp(uint256 _seconds) external {
        vm.warp(vm.getBlockTimestamp() + bound(_seconds, 1, 2 days));
    }

    function _min(uint256 _a, uint256 _b) internal pure returns (uint256) {
        return _a < _b ? _a : _b;
    }
}

contract PortfolioInvariantTest is Test {
    Handler internal handler;

    function setUp() public {
        handler = new Handler();
        bytes4[] memory selectors = new bytes4[](10);
        selectors[0] = Handler.startProgram.selector;
        selectors[1] = Handler.stake.selector;
        selectors[2] = Handler.withdraw.selector;
        selectors[3] = Handler.claimReward.selector;
        selectors[4] = Handler.createCampaign.selector;
        selectors[5] = Handler.claimOrReclaim.selector;
        selectors[6] = Handler.flip.selector;
        selectors[7] = Handler.settleOrRefund.selector;
        selectors[8] = Handler.bridgeSend.selector;
        selectors[9] = Handler.warp.selector;
        targetSelector(FuzzSelector({addr: address(handler), selectors: selectors}));
        targetContract(address(handler));
    }

    function invariant_StakingHoldsEveryStakeAndOwedReward() public view {
        StakingRewards staking = handler.staking();
        uint256 staked;
        uint256 owed;
        for (uint256 i = 0; i < 4; i++) {
            staked += staking.s_staked(handler.users(i));
            owed += staking.earned(handler.users(i));
        }
        assertEq(staking.s_totalStaked(), staked);
        assertEq(handler.token().balanceOf(address(staking)), staked);
        assertGe(handler.reward().balanceOf(address(staking)), owed);
    }

    function invariant_AirdropHoldsExactlyWhatCampaignsHaveLeft() public view {
        MerkleAirdrop airdrop = handler.airdrop();
        uint256 remaining;
        for (uint256 id = 1; id <= airdrop.s_campaignCount(); id++) {
            (,,, uint256 left) = airdrop.s_campaigns(id);
            remaining += left;
        }
        assertEq(handler.token().balanceOf(address(airdrop)), remaining);
    }

    function invariant_CoinFlipReservesCoverPendingFlips() public view {
        CoinFlip game = handler.game();
        uint256 reserved;
        for (uint256 i = 0; i < 4; i++) {
            (,,,, uint256 stake) = game.s_flips(game.s_activeFlip(handler.users(i)));
            reserved += 2 * stake;
        }
        assertEq(game.s_reserved(), reserved);
        assertGe(handler.token().balanceOf(address(game)), reserved);
        assertEq(address(game).balance, 0);
    }

    function invariant_BridgeNeitherCreatesNorDestroysSupply() public view {
        assertEq(handler.sent(), handler.delivered());
        assertEq(handler.token().totalSupply() + handler.remoteToken().totalSupply(), 4_500 ether);
    }
}
