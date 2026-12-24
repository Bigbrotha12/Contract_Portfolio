// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                      IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                     LIBRARIES
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title FamiliarArt
/// @author Rafael Mendoza
/// @notice Draws a familiar from a seed as a self-contained metadata URI, with no external hosting.
library FamiliarArt {
    using Strings for uint256;

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                   FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /// @param _tokenId token shown in the name
    /// @param _seed determines the appearance
    /// @param _level number of stars around the familiar; 0 leaves the trait out
    function tokenURI(uint256 _tokenId, bytes32 _seed, uint256 _level) internal pure returns (string memory) {
        string memory attributes =
            string.concat('{"trait_type":"Eyes","value":"', (1 + uint256(uint8(_seed[2])) % 3).toString(), '"}');
        if (_level > 0) {
            attributes = string.concat(attributes, ',{"trait_type":"Level","value":', _level.toString(), "}");
        }
        bytes memory json = abi.encodePacked(
            '{"name":"Familiar #',
            _tokenId.toString(),
            '","description":"An on-chain creature from an upgradeable collection.","attributes":[',
            attributes,
            '],"image":"data:image/svg+xml;base64,',
            Base64.encode(bytes(svg(_seed, _level))),
            '"}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(json));
    }

    function svg(bytes32 _seed, uint256 _level) internal pure returns (string memory) {
        uint256 hue = (uint256(uint8(_seed[0])) * 360) / 256;
        return string.concat(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="hsl(',
            ((hue + 200) % 360).toString(),
            ',35%,16%)"/>',
            _stars(_level),
            '<g fill="hsl(',
            hue.toString(),
            ',65%,62%)">',
            _ears(uint8(_seed[1]) % 3),
            '<ellipse cx="200" cy="232" rx="98" ry="88"/></g>',
            _eyes(1 + uint256(uint8(_seed[2])) % 3),
            '<path d="M180 272q20 16 40 0" fill="none" stroke="#17171c" stroke-width="5" stroke-linecap="round"/></svg>'
        );
    }

    function _ears(uint256 _kind) private pure returns (string memory) {
        if (_kind == 0) return '<path d="M118 190L124 92L186 158ZM282 190L276 92L214 158Z"/>';
        if (_kind == 1) return '<circle cx="130" cy="150" r="34"/><circle cx="270" cy="150" r="34"/>';
        return '<ellipse cx="160" cy="122" rx="18" ry="62"/><ellipse cx="240" cy="122" rx="18" ry="62"/>';
    }

    function _eyes(uint256 _count) private pure returns (string memory result) {
        uint256 x = 200 - (_count - 1) * 28;
        for (uint256 i = 0; i < _count; i++) {
            string memory cx = (x + i * 56).toString();
            result = string.concat(
                result,
                '<circle cx="',
                cx,
                '" cy="222" r="20" fill="#fff"/><circle cx="',
                cx,
                '" cy="224" r="10" fill="#17171c"/>'
            );
        }
    }

    function _stars(uint256 _count) private pure returns (string memory result) {
        for (uint256 i = 0; i < _count; i++) {
            result = string.concat(
                result,
                '<path transform="translate(',
                (40 + i * 80).toString(),
                ' 44)" d="M0-18L5-5L18 0L5 5L0 18L-5 5L-18 0L-5-5Z" fill="#ffd76a"/>'
            );
        }
    }
}
