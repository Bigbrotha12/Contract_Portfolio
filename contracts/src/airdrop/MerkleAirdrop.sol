// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title MerkleAirdrop
/// @author Rafael Mendoza
/// @notice Lets anyone fund an airdrop whose recipients are committed to by a single Merkle root.
/// @dev Each campaign has its own escrow, so one campaign can never spend another's tokens.
/// @dev Leaves are double-hashed `(address, uint256)` pairs, compatible with OpenZeppelin's `StandardMerkleTree`.
contract MerkleAirdrop {
    using SafeERC20 for IERC20;

    struct Campaign {
        address sponsor;
        uint64 deadline;
        bytes32 root;
        uint256 remaining;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    uint256 public constant MIN_DURATION = 1 hours;
    uint256 public constant MAX_DURATION = 365 days;

    IERC20 public immutable i_token;

    uint256 public s_campaignCount;
    mapping(uint256 campaignId => Campaign campaign) public s_campaigns;
    mapping(uint256 campaignId => mapping(address account => bool claimed)) public s_claimed;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event CampaignCreated(
        uint256 indexed campaignId, address indexed sponsor, bytes32 root, uint256 funding, uint256 deadline
    );
    event Claimed(uint256 indexed campaignId, address indexed account, uint256 amount);
    event Reclaimed(uint256 indexed campaignId, address indexed sponsor, uint256 amount);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error MerkleAirdrop__InvalidRoot();
    error MerkleAirdrop__ZeroFunding();
    error MerkleAirdrop__InvalidDuration(uint256 duration);
    error MerkleAirdrop__UnknownCampaign(uint256 campaignId);
    error MerkleAirdrop__Expired(uint256 deadline);
    error MerkleAirdrop__StillActive(uint256 deadline);
    error MerkleAirdrop__AlreadyClaimed(address account);
    error MerkleAirdrop__InvalidProof();
    error MerkleAirdrop__InsufficientFunding(uint256 remaining, uint256 requested);
    error MerkleAirdrop__NotSponsor(address caller);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    constructor(IERC20 _token) {
        i_token = _token;
    }

    /// @notice Creates and funds a campaign.
    /// @param _root Merkle root of all (account, amount) pairs
    /// @param _funding tokens escrowed for claims; should equal the sum of all amounts in the tree
    /// @param _duration seconds during which claims are open
    /// @return campaignId identifier used to claim and reclaim
    function createCampaign(bytes32 _root, uint256 _funding, uint256 _duration) external returns (uint256 campaignId) {
        if (_root == bytes32(0)) revert MerkleAirdrop__InvalidRoot();
        if (_funding == 0) revert MerkleAirdrop__ZeroFunding();
        if (_duration < MIN_DURATION || _duration > MAX_DURATION) revert MerkleAirdrop__InvalidDuration(_duration);

        campaignId = ++s_campaignCount;
        // forge-lint: disable-next-line(unsafe-typecast)
        uint64 deadline = uint64(block.timestamp + _duration);
        s_campaigns[campaignId] = Campaign({sponsor: msg.sender, deadline: deadline, root: _root, remaining: _funding});
        emit CampaignCreated(campaignId, msg.sender, _root, _funding, deadline);

        i_token.safeTransferFrom(msg.sender, address(this), _funding);
    }

    /// @notice Sends an allocation to its account. Anyone may submit the claim and pay its gas.
    /// @dev Each account can claim once per campaign, even if the tree lists it more than once.
    function claim(uint256 _campaignId, address _account, uint256 _amount, bytes32[] calldata _proof) external {
        Campaign storage campaign = s_campaigns[_campaignId];
        if (campaign.sponsor == address(0)) revert MerkleAirdrop__UnknownCampaign(_campaignId);
        if (block.timestamp >= campaign.deadline) revert MerkleAirdrop__Expired(campaign.deadline);
        if (s_claimed[_campaignId][_account]) revert MerkleAirdrop__AlreadyClaimed(_account);

        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(_account, _amount))));
        if (!MerkleProof.verifyCalldata(_proof, campaign.root, leaf)) revert MerkleAirdrop__InvalidProof();

        uint256 remaining = campaign.remaining;
        if (_amount > remaining) revert MerkleAirdrop__InsufficientFunding(remaining, _amount);

        s_claimed[_campaignId][_account] = true;
        campaign.remaining = remaining - _amount;
        emit Claimed(_campaignId, _account, _amount);

        i_token.safeTransfer(_account, _amount);
    }

    /// @notice Returns unclaimed tokens to the sponsor after the deadline.
    function reclaim(uint256 _campaignId) external {
        Campaign storage campaign = s_campaigns[_campaignId];
        if (msg.sender != campaign.sponsor) revert MerkleAirdrop__NotSponsor(msg.sender);
        if (block.timestamp < campaign.deadline) revert MerkleAirdrop__StillActive(campaign.deadline);

        uint256 amount = campaign.remaining;
        campaign.remaining = 0;
        emit Reclaimed(_campaignId, msg.sender, amount);

        i_token.safeTransfer(msg.sender, amount);
    }
}
