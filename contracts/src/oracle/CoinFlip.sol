// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Address} from "@openzeppelin/contracts/utils/Address.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {VRFV2PlusWrapperConsumerBase} from "@chainlink/contracts/src/v0.8/vrf/dev/VRFV2PlusWrapperConsumerBase.sol";
import {VRFV2PlusClient} from "@chainlink/contracts/src/v0.8/vrf/dev/libraries/VRFV2PlusClient.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title CoinFlip
/// @author Rafael Mendoza
/// @notice Double-or-nothing coin flip settled by Chainlink VRF v2.5.
/// @dev Players pay the oracle fee themselves (direct funding), so there is no subscription to maintain.
/// @dev The contract has no owner. The bankroll is whatever unreserved token balance it holds.
contract CoinFlip is VRFV2PlusWrapperConsumerBase, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum Status {
        None,
        Pending,
        Won,
        Lost,
        Refunded
    }

    struct Flip {
        address player;
        uint64 placedAt;
        Status status;
        bool heads;
        uint256 stake;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    uint256 public constant MIN_STAKE = 1 ether;
    uint256 public constant MAX_STAKE = 50 ether;
    /// @dev Results normally arrive within a minute. The long delay stops a player who sees a losing result in the
    /// @dev mempool from cancelling the bet before it settles.
    uint256 public constant REFUND_DELAY = 25 hours;
    uint32 public constant CALLBACK_GAS_LIMIT = 150_000;
    uint16 private constant CONFIRMATIONS = 3;
    uint32 private constant NUM_WORDS = 1;

    IERC20 public immutable i_token;

    uint256 public s_reserved;
    mapping(uint256 requestId => Flip flip) public s_flips;
    mapping(address player => uint256 requestId) public s_activeFlip;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event FlipPlaced(uint256 indexed requestId, address indexed player, bool heads, uint256 stake);
    event FlipSettled(uint256 indexed requestId, address indexed player, bool won, uint256 payout);
    event FlipRefunded(uint256 indexed requestId, address indexed player, uint256 stake);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error CoinFlip__InvalidStake(uint256 stake);
    error CoinFlip__FlipPending(uint256 requestId);
    error CoinFlip__InsufficientBankroll(uint256 available, uint256 required);
    error CoinFlip__InsufficientFee(uint256 sent, uint256 required);
    error CoinFlip__NotRefundable(uint256 requestId);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    constructor(IERC20 _token, address _vrfWrapper) VRFV2PlusWrapperConsumerBase(_vrfWrapper) {
        i_token = _token;
    }

    /// @notice Places a bet. Send at least the VRF fee in ETH; any excess is returned.
    /// @param _heads the side the player bets on
    /// @param _stake amount of tokens at risk
    function flip(bool _heads, uint256 _stake) external payable nonReentrant returns (uint256 requestId) {
        if (_stake < MIN_STAKE || _stake > MAX_STAKE) revert CoinFlip__InvalidStake(_stake);
        if (s_activeFlip[msg.sender] != 0) revert CoinFlip__FlipPending(s_activeFlip[msg.sender]);
        uint256 available = bankroll();
        if (available < _stake) revert CoinFlip__InsufficientBankroll(available, _stake);
        uint256 fee = i_vrfV2PlusWrapper.calculateRequestPriceNative(CALLBACK_GAS_LIMIT, NUM_WORDS);
        if (msg.value < fee) revert CoinFlip__InsufficientFee(msg.value, fee);

        s_reserved += 2 * _stake;
        i_token.safeTransferFrom(msg.sender, address(this), _stake);

        (requestId,) = requestRandomnessPayInNative(
            CALLBACK_GAS_LIMIT,
            CONFIRMATIONS,
            NUM_WORDS,
            VRFV2PlusClient._argsToBytes(VRFV2PlusClient.ExtraArgsV1({nativePayment: true}))
        );
        // forge-lint: disable-next-item(unsafe-typecast)
        s_flips[requestId] = Flip({
            player: msg.sender, placedAt: uint64(block.timestamp), status: Status.Pending, heads: _heads, stake: _stake
        });
        s_activeFlip[msg.sender] = requestId;
        emit FlipPlaced(requestId, msg.sender, _heads, _stake);

        if (msg.value > fee) Address.sendValue(payable(msg.sender), msg.value - fee);
    }

    /// @notice Returns the stake of a flip the oracle never answered. Anyone may trigger it.
    function refund(uint256 _requestId) external nonReentrant {
        Flip storage bet = s_flips[_requestId];
        if (bet.status != Status.Pending || block.timestamp < bet.placedAt + REFUND_DELAY) {
            revert CoinFlip__NotRefundable(_requestId);
        }

        bet.status = Status.Refunded;
        _release(bet);
        emit FlipRefunded(_requestId, bet.player, bet.stake);

        i_token.safeTransfer(bet.player, bet.stake);
    }

    /// @notice Tokens available to cover new bets.
    function bankroll() public view returns (uint256) {
        return i_token.balanceOf(address(this)) - s_reserved;
    }

    /// @dev Must not revert: the oracle does not retry a failed callback.
    function fulfillRandomWords(uint256 _requestId, uint256[] memory _randomWords) internal override {
        Flip storage bet = s_flips[_requestId];
        if (bet.status != Status.Pending) return;

        bool won = (_randomWords[0] % 2 == 0) == bet.heads;
        uint256 payout = won ? 2 * bet.stake : 0;
        bet.status = won ? Status.Won : Status.Lost;
        _release(bet);
        emit FlipSettled(_requestId, bet.player, won, payout);

        if (won) i_token.safeTransfer(bet.player, payout);
    }

    function _release(Flip storage _bet) private {
        s_reserved -= 2 * _bet.stake;
        delete s_activeFlip[_bet.player];
    }
}
