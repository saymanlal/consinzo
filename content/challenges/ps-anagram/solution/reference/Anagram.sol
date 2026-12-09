// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract Anagram {
    function isAnagram(string memory a, string memory b) public pure returns (bool) {
        bytes memory x = bytes(a);
        bytes memory y = bytes(b);
        if (x.length != y.length) return false;
        int256[26] memory counts;
        for (uint256 i = 0; i < x.length; i++) {
            counts[uint8(x[i]) - 97]++;
            counts[uint8(y[i]) - 97]--;
        }
        for (uint256 k = 0; k < 26; k++) {
            if (counts[k] != 0) return false;
        }
        return true;
    }
}
