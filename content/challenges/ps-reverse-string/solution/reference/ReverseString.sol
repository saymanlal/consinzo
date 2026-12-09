// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ReverseString {
    function reverse(string memory text) public pure returns (string memory) {
        bytes memory b = bytes(text);
        uint256 n = b.length;
        bytes memory out = new bytes(n);
        for (uint256 i = 0; i < n; i++) {
            out[i] = b[n - 1 - i];
        }
        return string(out);
    }
}
