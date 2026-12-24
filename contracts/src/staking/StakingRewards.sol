// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title StakingRewards
/// @author Rafael Mendoza
/// @notice Distributes a pre-funded reward to stakers, pro rata by amount and time.
/// @dev Based on the Synthetix reward-per-token accumulator. Neither token may charge transfer fees or rebase.
/// @dev The owner can start programs but has no access to stakes or to rewards already committed.
contract StakingRewards is Ownable2Step, ReentrancyGuard {
    using SafeERC20 for IERC20;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    uint256 private constant PRECISION = 1e18;

    IERC20 public immutable i_stakingToken;
    IERC20 public immutable i_rewardToken;

    uint256 public s_finishAt;
    uint256 public s_updatedAt;
    uint256 public s_rewardRate;
    uint256 public s_rewardPerTokenStored;
    uint256 public s_totalStaked;
    /// @dev Rewards streamed while nobody was staked. They are added to the next program.
    uint256 public s_idleRewards;
    mapping(address user => uint256 amount) public s_staked;
    mapping(address user => uint256 rewardPerToken) public s_rewardPerTokenPaid;
    mapping(address user => uint256 amount) public s_rewards;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event ProgramStarted(uint256 reward, uint256 rewardRate, uint256 finishAt);
    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event RewardPaid(address indexed user, uint256 amount);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error StakingRewards__ZeroAmount();
    error StakingRewards__SameToken();
    error StakingRewards__ProgramActive(uint256 finishAt);
    error StakingRewards__RewardTooSmall();
    error StakingRewards__InsufficientStake(uint256 staked, uint256 requested);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   MODIFIERS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    modifier updateReward(address _user) {
        uint256 applicable = lastTimeRewardApplicable();
        if (s_totalStaked == 0) s_idleRewards += (applicable - s_updatedAt) * s_rewardRate;
        s_rewardPerTokenStored = rewardPerToken();
        s_updatedAt = applicable;
        if (_user != address(0)) {
            s_rewards[_user] = earned(_user);
            s_rewardPerTokenPaid[_user] = s_rewardPerTokenStored;
        }
        _;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    constructor(IERC20 _stakingToken, IERC20 _rewardToken, address _owner) Ownable(_owner) {
        if (_stakingToken == _rewardToken) revert StakingRewards__SameToken();
        i_stakingToken = _stakingToken;
        i_rewardToken = _rewardToken;
    }

    /// @notice Pulls the reward from the owner and streams it, plus any idle rewards, over the given duration.
    /// @dev Only possible while no program is running, so terms cannot change under existing stakers.
    /// @param _reward tokens to add
    /// @param _duration program length in seconds
    function startProgram(uint256 _reward, uint256 _duration) external onlyOwner updateReward(address(0)) {
        if (block.timestamp < s_finishAt) revert StakingRewards__ProgramActive(s_finishAt);
        if (_duration == 0) revert StakingRewards__ZeroAmount();

        uint256 total = _reward + s_idleRewards;
        uint256 rate = total / _duration;
        // slither-disable-next-line incorrect-equality
        if (rate == 0) revert StakingRewards__RewardTooSmall();

        s_idleRewards = 0;
        s_rewardRate = rate;
        s_updatedAt = block.timestamp;
        s_finishAt = block.timestamp + _duration;
        emit ProgramStarted(total, rate, s_finishAt);

        i_rewardToken.safeTransferFrom(msg.sender, address(this), _reward);
    }

    /// @notice Deposits tokens and starts earning.
    function stake(uint256 _amount) external nonReentrant updateReward(msg.sender) {
        if (_amount == 0) revert StakingRewards__ZeroAmount();

        s_totalStaked += _amount;
        s_staked[msg.sender] += _amount;
        emit Staked(msg.sender, _amount);

        i_stakingToken.safeTransferFrom(msg.sender, address(this), _amount);
    }

    /// @notice Withdraws stake. Accrued rewards stay claimable.
    function withdraw(uint256 _amount) external nonReentrant updateReward(msg.sender) {
        if (_amount == 0) revert StakingRewards__ZeroAmount();
        uint256 staked = s_staked[msg.sender];
        if (_amount > staked) revert StakingRewards__InsufficientStake(staked, _amount);

        s_staked[msg.sender] = staked - _amount;
        s_totalStaked -= _amount;
        emit Withdrawn(msg.sender, _amount);

        i_stakingToken.safeTransfer(msg.sender, _amount);
    }

    /// @notice Pays out the caller's accrued rewards.
    function claimReward() external nonReentrant updateReward(msg.sender) {
        uint256 reward = s_rewards[msg.sender];
        // slither-disable-next-line incorrect-equality
        if (reward == 0) return;

        s_rewards[msg.sender] = 0;
        emit RewardPaid(msg.sender, reward);

        i_rewardToken.safeTransfer(msg.sender, reward);
    }

    /// @notice Latest timestamp that counts towards rewards.
    function lastTimeRewardApplicable() public view returns (uint256) {
        return block.timestamp < s_finishAt ? block.timestamp : s_finishAt;
    }

    /// @notice Accumulated reward per staked token, scaled by 1e18.
    function rewardPerToken() public view returns (uint256) {
        if (s_totalStaked == 0) return s_rewardPerTokenStored;
        uint256 elapsed = lastTimeRewardApplicable() - s_updatedAt;
        return s_rewardPerTokenStored + (elapsed * s_rewardRate * PRECISION) / s_totalStaked;
    }

    /// @notice Unclaimed rewards of an account.
    function earned(address _user) public view returns (uint256) {
        uint256 delta = rewardPerToken() - s_rewardPerTokenPaid[_user];
        return s_rewards[_user] + (s_staked[_user] * delta) / PRECISION;
    }
}
