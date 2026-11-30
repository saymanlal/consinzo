// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

contract ClickCounter {
    uint256 public count;

    function increment() external {
        count += 1;
    }

    function decrement() external {
        require(count > 0, "COUNT_ZERO");
        count -= 1;
    }

    function reset() external {
        count = 0;
    }
}
