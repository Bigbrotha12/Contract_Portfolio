// SPDX-License-Identifier: MIT

pragma solidity 0.8.20;

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                IMPORTS
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import {Arrays} from "@openzeppelin/contracts/utils/Arrays.sol";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//                                                LIBRARY
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

/// @title MerkleTreeUtils
/// @notice Builds and verifies sorted Merkle trees compatible with OpenZeppelin's MerkleProof.
/// @dev Leaves are value-sorted at every level so proofs verify against OZ MerkleProof._hashPair.
library MerkleTreeUtils {
    using Arrays for bytes32[];

    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                                FUNCTIONS
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

    /// @notice Hashes each (recipient, amount) pair into a leaf and returns leaves sorted ascending.
    /// @param _recipients addresses entitled to a claim.
    /// @param _amounts amount each address may claim.
    function createLeaves(address[] memory _recipients, uint256[] memory _amounts)
        external
        pure
        returns (bytes32[] memory)
    {
        if (_recipients.length != _amounts.length) revert("Invalid input");

        bytes32[] memory leaves = new bytes32[](_recipients.length);

        for (uint256 i = 0; i < _recipients.length; i++) {
            leaves[i] = keccak256(abi.encodePacked(_recipients[i], _amounts[i]));
        }

        return leaves.sort();
    }

    /// @notice Computes the root of a sorted Merkle tree.
    /// @dev Odd levels duplicate the last node, matching the tree built by computeProof.
    /// @param _hashedLeaves leaves to be hashed into a tree. Sorted ascending if unsorted.
    function computeMerkleRoot(bytes32[] memory _hashedLeaves) public pure returns (bytes32[] memory) {
        if (_hashedLeaves.length == 0) revert("Invalid leaves");
        if (_hashedLeaves.length == 1) {
            bytes32[] memory single = new bytes32[](1);
            single[0] = _hashedLeaves[0];
            return single;
        }

        _hashedLeaves.sort();
        bytes32[] memory level = _hashedLeaves;
        while (level.length > 1) {
            if (level.length % 2 != 0) {
                level = _pad(level);
            }

            bytes32[] memory next = new bytes32[](level.length / 2);
            for (uint256 i = 0; i < next.length; i++) {
                next[i] = keccak256(abi.encodePacked(level[2 * i], level[2 * i + 1]));
            }

            level = next.sort();
        }

        bytes32[] memory root = new bytes32[](1);
        root[0] = level[0];
        return root;
    }

    /// @notice Computes the sibling path proving a leaf belongs to the tree.
    /// @param _leaves sorted leaves (as returned by createLeaves).
    /// @param _address claimer address.
    /// @param _amount amount claimed by the address.
    function computeProof(bytes32[] memory _leaves, address _address, uint256 _amount)
        external
        pure
        returns (bytes32[] memory)
    {
        bytes32 leaf = keccak256(abi.encodePacked(_address, _amount));
        _leaves.sort();
        uint256 index = _indexOf(_leaves, leaf);
        if (index == type(uint256).max) revert("Leaf not found");

        bytes32[] memory proof = new bytes32[](_treeHeight(_leaves.length));
        bytes32[] memory level = _leaves;
        uint256 proofIndex;

        while (level.length > 1) {
            if (level.length % 2 != 0) {
                level = _pad(level);
            }

            // Sibling is the adjacent element in the sorted level.
            proof[proofIndex++] = index % 2 == 0 ? level[index + 1] : level[index - 1];

            // Parent hash of the leaf's pair.
            bytes32 parent = index % 2 == 0
                ? keccak256(abi.encodePacked(level[index], level[index + 1]))
                : keccak256(abi.encodePacked(level[index - 1], level[index]));

            bytes32[] memory next = new bytes32[](level.length / 2);
            for (uint256 i = 0; i < next.length; i++) {
                next[i] = keccak256(abi.encodePacked(level[2 * i], level[2 * i + 1]));
            }

            level = next.sort();
            index = _indexOf(level, parent);
        }

        return proof;
    }

    /// @notice Duplicates the last node of an odd-length level so it can be paired.
    function _pad(bytes32[] memory _level) private pure returns (bytes32[] memory) {
        bytes32[] memory padded = new bytes32[](_level.length + 1);
        for (uint256 i = 0; i < _level.length; i++) {
            padded[i] = _level[i];
        }
        padded[_level.length] = _level[_level.length - 1];
        return padded;
    }

    /// @notice Returns the number of internal levels in a tree with the given leaf count.
    function _treeHeight(uint256 _numLeaves) private pure returns (uint256) {
        uint256 height;
        while (_numLeaves > 1) {
            _numLeaves = (_numLeaves + 1) / 2;
            height++;
        }
        return height;
    }

    /// @notice Finds the index of a value in a sorted array, or returns type(uint256).max.
    function _indexOf(bytes32[] memory _arr, bytes32 _data) private pure returns (uint256) {
        for (uint256 i = 0; i < _arr.length; i++) {
            if (_arr[i] == _data) return i;
        }
        return type(uint256).max;
    }
}
