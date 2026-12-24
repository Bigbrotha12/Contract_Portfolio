// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {ERC721Upgradeable} from "@openzeppelin/contracts-upgradeable/token/ERC721/ERC721Upgradeable.sol";
import {ERC2981Upgradeable} from "@openzeppelin/contracts-upgradeable/token/common/ERC2981Upgradeable.sol";
import {Ownable2StepUpgradeable} from "@openzeppelin/contracts-upgradeable/access/Ownable2StepUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {FamiliarArt} from "./FamiliarArt.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     CONTRACTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title FamiliarV1
/// @author Rafael Mendoza
/// @notice First version of an upgradeable, personal NFT collection with on-chain art.
/// @dev Runs behind an ERC-1967 proxy (UUPS). State lives in ERC-7201 namespaces to keep upgrades collision-free.
contract FamiliarV1 is ERC721Upgradeable, ERC2981Upgradeable, Ownable2StepUpgradeable, UUPSUpgradeable {
    /// @custom:storage-location erc7201:portfolio.storage.Familiar
    struct FamiliarStorage {
        uint256 supply;
    }

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                STORAGE VARIABLE
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    uint256 public constant MAX_SUPPLY = 100;
    uint96 public constant ROYALTY_BPS = 500;

    // keccak256(abi.encode(uint256(keccak256("portfolio.storage.Familiar")) - 1)) & ~bytes32(uint256(0xff))
    bytes32 private constant FAMILIAR_STORAGE = 0xcb3e09994d1507a2234e1a905889f57500182b189b398eec1a7709dee43ccc00;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                     ERRORS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    error Familiar__SoldOut();

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /// @notice Sets up a new proxy. Runs once, in the same transaction that deploys it.
    function initialize(address _owner) external initializer {
        __ERC721_init("Familiar", "FAM");
        __ERC2981_init();
        __Ownable_init(_owner);
        _setDefaultRoyalty(_owner, ROYALTY_BPS);
    }

    /// @notice Mints the next familiar to the collection owner.
    function mint() external onlyOwner returns (uint256 tokenId) {
        FamiliarStorage storage $ = _familiarStorage();
        if ($.supply == MAX_SUPPLY) revert Familiar__SoldOut();
        tokenId = ++$.supply;
        _safeMint(msg.sender, tokenId);
    }

    /// @notice Number of familiars minted.
    function totalSupply() external view returns (uint256) {
        return _familiarStorage().supply;
    }

    /// @notice Version of the implementation behind the proxy.
    function version() external pure virtual returns (string memory) {
        return "1";
    }

    /// @notice On-chain metadata and image.
    function tokenURI(uint256 _tokenId) public view virtual override returns (string memory) {
        _requireOwned(_tokenId);
        return FamiliarArt.tokenURI(_tokenId, _seed(_tokenId), 0);
    }

    function supportsInterface(bytes4 _interfaceId)
        public
        view
        override(ERC721Upgradeable, ERC2981Upgradeable)
        returns (bool)
    {
        return super.supportsInterface(_interfaceId);
    }

    function _authorizeUpgrade(address) internal override onlyOwner {}

    function _seed(uint256 _tokenId) internal view returns (bytes32) {
        return keccak256(abi.encode(address(this), _tokenId));
    }

    function _familiarStorage() private pure returns (FamiliarStorage storage $) {
        assembly {
            $.slot := FAMILIAR_STORAGE
        }
    }
}
