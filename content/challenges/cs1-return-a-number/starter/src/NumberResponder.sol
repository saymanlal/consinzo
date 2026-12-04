// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract NumberResponder {
    uint256 public constant MAGIC = 42;

    function getMagic() external pure returns (uint256) {
        // TODO: return MAGIC
        return 0;
    }

    function doubleAndEcho(uint256 x) external pure returns (uint256 original, uint256 doubled) {
        // TODO: return x and x * 2
        return (0, 0);
    }
}
