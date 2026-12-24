// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {FamiliarV1} from "./FamiliarV1.sol";
import {FamiliarArt} from "./FamiliarArt.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title FamiliarV2
/// @author Rafael Mendoza
/// @notice Adds training: owners can level up their familiars, which changes the artwork.
/// @dev New state uses its own namespace. No reinitializer is needed because untrained familiars start at level 1.
contract FamiliarV2 is FamiliarV1 {
    /// @custom:storage-location erc7201:portfolio.storage.Training
    struct TrainingStorage {
        mapping(uint256 tokenId => uint256 count) sessions;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    uint256 public constant MAX_LEVEL = 5;

    // keccak256(abi.encode(uint256(keccak256("portfolio.storage.Training")) - 1)) & ~bytes32(uint256(0xff))
    bytes32 private constant TRAINING_STORAGE = 0x4c13a352850c1b1d2b02e4f685132c9533b8a42304be36373fc5d96dbff81a00;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     EVENTS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    event Trained(uint256 indexed tokenId, uint256 level);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error Familiar__NotTokenOwner(uint256 tokenId);
    error Familiar__MaxLevel(uint256 tokenId);

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /// @notice Raises a familiar by one level.
    function train(uint256 _tokenId) external {
        if (_requireOwned(_tokenId) != msg.sender) revert Familiar__NotTokenOwner(_tokenId);
        uint256 current = level(_tokenId);
        if (current == MAX_LEVEL) revert Familiar__MaxLevel(_tokenId);
        _trainingStorage().sessions[_tokenId] = current;
        emit Trained(_tokenId, current + 1);
    }

    /// @inheritdoc FamiliarV1
    function version() external pure override returns (string memory) {
        return "2";
    }

    /// @notice Level of a familiar, starting at 1.
    function level(uint256 _tokenId) public view returns (uint256) {
        _requireOwned(_tokenId);
        return _trainingStorage().sessions[_tokenId] + 1;
    }

    /// @inheritdoc FamiliarV1
    function tokenURI(uint256 _tokenId) public view override returns (string memory) {
        return FamiliarArt.tokenURI(_tokenId, _seed(_tokenId), level(_tokenId));
    }

    function _trainingStorage() private pure returns (TrainingStorage storage $) {
        assembly {
            $.slot := TRAINING_STORAGE
        }
    }
}
