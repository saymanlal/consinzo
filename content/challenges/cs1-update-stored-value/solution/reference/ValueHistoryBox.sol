// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ValueHistoryBox {
    uint256 public currentValue;
    uint256 public previousValue;
    uint256 public updateCount;

    constructor(uint256 initialValue) {
        currentValue = initialValue;
    }

    function updateValue(uint256 nextValue) external {
        previousValue = currentValue;
        currentValue = nextValue;
        updateCount += 1;
    }
}
