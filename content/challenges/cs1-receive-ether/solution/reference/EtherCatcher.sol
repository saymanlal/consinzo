// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract EtherCatcher {
    uint256 public receiveCalls;
    uint256 public fallbackCalls;
    uint256 public totalReceived;

    receive() external payable {
        receiveCalls += 1;
        totalReceived += msg.value;
    }

    fallback() external payable {
        fallbackCalls += 1;
        totalReceived += msg.value;
    }
}
