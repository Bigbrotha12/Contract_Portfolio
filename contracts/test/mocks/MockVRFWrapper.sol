// SPDX-License-Identifier: MIT

pragma solidity 0.8.30;

import {VRFV2PlusWrapperConsumerBase} from "@chainlink/contracts/src/v0.8/vrf/dev/VRFV2PlusWrapperConsumerBase.sol";

/// @notice Stand-in for Chainlink's VRF v2.5 wrapper. Results are supplied by the caller of `fulfill`.
contract MockVRFWrapper {
    struct Request {
        address consumer;
        uint32 gasLimit;
    }

    uint256 public constant PRICE = 0.0001 ether;

    uint256 public lastRequestId;
    mapping(uint256 requestId => Request request) public requests;

    function requestRandomWordsInNative(uint32 _gasLimit, uint16, uint32, bytes calldata)
        external
        payable
        returns (uint256 requestId)
    {
        require(msg.value >= PRICE, "fee too low");
        requestId = ++lastRequestId;
        requests[requestId] = Request(msg.sender, _gasLimit);
    }

    /// @dev Like the real coordinator, this guarantees the callback its full gas and tolerates a failing callback.
    function fulfill(uint256 _requestId, uint256 _word) external returns (bool success) {
        Request memory request = requests[_requestId];
        require(gasleft() - gasleft() / 64 > uint256(request.gasLimit) + 10_000, "not enough gas");
        uint256[] memory words = new uint256[](1);
        words[0] = _word;
        (success,) = request.consumer.call{gas: request.gasLimit}(
            abi.encodeCall(VRFV2PlusWrapperConsumerBase.rawFulfillRandomWords, (_requestId, words))
        );
    }

    function calculateRequestPriceNative(uint32, uint32) external pure returns (uint256) {
        return PRICE;
    }

    function estimateRequestPriceNative(uint32, uint32, uint256) external pure returns (uint256) {
        return PRICE;
    }

    function link() external pure returns (address) {
        return address(0);
    }
}
