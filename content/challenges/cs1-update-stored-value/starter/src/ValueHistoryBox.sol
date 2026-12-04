// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ValueHistoryBox {
    uint256 public currentValue;
    uint256 public previousValue;
    uint256 public updateCount;

    constructor(uint256 initialValue) {
        // TODO: set currentValue = initialValue
    }

    function updateValue(uint256 nextValue) external {
        // TODO: shift previousValue, update currentValue, increment updateCount
        revert("NOT_IMPLEMENTED");
    }
}
