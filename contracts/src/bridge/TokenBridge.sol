// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {DemoToken} from "./../token/DemoToken.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title TokenBridge
/// @author Rafael Mendoza
/// @notice Burn-and-mint bridge endpoint. One instance is deployed on each connected chain.
/// @dev An off-chain attester signs an EIP-712 message for every `Sent` event. Anyone can deliver that message.
/// @dev The attester is fully trusted to report burns honestly. If its key leaks, `DAILY_LIMIT` slows unbacked minting
/// @dev until the owner pauses the bridge or rotates the attester.
contract TokenBridge is EIP712, Ownable2Step, Pausable {
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    bytes32 public constant TRANSFER_TYPEHASH = keccak256(
        "Transfer(uint256 sourceChainId,address sourceBridge,uint256 nonce,address recipient,uint256 amount)"
    );
    uint256 public constant MAX_TRANSFER = 1_000 ether;
    uint256 public constant DAILY_LIMIT = 10_000_000 ether;

    DemoToken public immutable i_token;

    address public s_attester;
    mapping(uint256 chainId => address bridge) public s_remotes;
    mapping(uint256 chainId => uint256 nonce) public s_nextNonce;
    /// @dev Keyed by the signed digest, so one delivered message can never block a different one.
    mapping(bytes32 digest => bool delivered) public s_delivered;
    mapping(uint256 day => uint256 amount) public s_mintedOnDay;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event Sent(
        uint256 indexed destinationChainId,
        uint256 indexed nonce,
        address indexed sender,
        address destinationBridge,
        address recipient,
        uint256 amount
    );
    event Delivered(uint256 indexed sourceChainId, uint256 indexed nonce, address indexed recipient, uint256 amount);
    event RemoteChanged(uint256 indexed chainId, address bridge);
    event AttesterChanged(address indexed attester);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error TokenBridge__UnknownChain(uint256 chainId);
    error TokenBridge__InvalidAmount(uint256 amount);
    error TokenBridge__ZeroAddress();
    error TokenBridge__AlreadyDelivered(uint256 sourceChainId, uint256 nonce);
    error TokenBridge__InvalidSignature();
    error TokenBridge__DailyLimitExceeded(uint256 available, uint256 requested);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    constructor(DemoToken _token, address _attester, address _owner) EIP712("TokenBridge", "1") Ownable(_owner) {
        if (_attester == address(0)) revert TokenBridge__ZeroAddress();
        i_token = _token;
        s_attester = _attester;
        emit AttesterChanged(_attester);
    }

    /// @notice Burns the caller's tokens and announces a transfer to another chain.
    /// @dev Requires an allowance.
    function send(uint256 _destinationChainId, address _recipient, uint256 _amount)
        external
        whenNotPaused
        returns (uint256 nonce)
    {
        address remote = s_remotes[_destinationChainId];
        if (remote == address(0)) revert TokenBridge__UnknownChain(_destinationChainId);
        if (_recipient == address(0)) revert TokenBridge__ZeroAddress();
        if (_amount == 0 || _amount > MAX_TRANSFER) revert TokenBridge__InvalidAmount(_amount);

        nonce = s_nextNonce[_destinationChainId]++;
        emit Sent(_destinationChainId, nonce, msg.sender, remote, _recipient, _amount);

        i_token.burnFrom(msg.sender, _amount);
    }

    /// @notice Mints tokens for a transfer burned on another chain.
    /// @dev Transfers can arrive in any order. Each one is delivered at most once.
    /// @param _signature attester signature over the transfer
    function deliver(
        uint256 _sourceChainId,
        uint256 _nonce,
        address _recipient,
        uint256 _amount,
        bytes calldata _signature
    ) external whenNotPaused {
        address remote = s_remotes[_sourceChainId];
        if (remote == address(0)) revert TokenBridge__UnknownChain(_sourceChainId);

        bytes32 digest = hashTransfer(_sourceChainId, remote, _nonce, _recipient, _amount);
        if (s_delivered[digest]) revert TokenBridge__AlreadyDelivered(_sourceChainId, _nonce);
        if (ECDSA.recoverCalldata(digest, _signature) != s_attester) revert TokenBridge__InvalidSignature();

        uint256 day = block.timestamp / 1 days;
        uint256 available = DAILY_LIMIT - s_mintedOnDay[day];
        if (_amount > available) revert TokenBridge__DailyLimitExceeded(available, _amount);

        s_delivered[digest] = true;
        s_mintedOnDay[day] += _amount;
        emit Delivered(_sourceChainId, _nonce, _recipient, _amount);

        i_token.mint(_recipient, _amount);
    }

    /// @notice Connects a bridge on another chain. The zero address disconnects the chain.
    function setRemote(uint256 _chainId, address _bridge) external onlyOwner {
        if (_chainId == block.chainid) revert TokenBridge__UnknownChain(_chainId);
        s_remotes[_chainId] = _bridge;
        emit RemoteChanged(_chainId, _bridge);
    }

    /// @notice Rotates the attester. Undelivered messages signed by the old one stop working.
    function setAttester(address _attester) external onlyOwner {
        if (_attester == address(0)) revert TokenBridge__ZeroAddress();
        s_attester = _attester;
        emit AttesterChanged(_attester);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    /// @notice EIP-712 digest the attester signs for a transfer arriving on this chain.
    function hashTransfer(
        uint256 _sourceChainId,
        address _sourceBridge,
        uint256 _nonce,
        address _recipient,
        uint256 _amount
    ) public view returns (bytes32) {
        return _hashTypedDataV4(
            keccak256(abi.encode(TRANSFER_TYPEHASH, _sourceChainId, _sourceBridge, _nonce, _recipient, _amount))
        );
    }
}
