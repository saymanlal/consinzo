// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CountVowels {
    function countVowels(string memory text) public pure returns (uint256 count) {
        bytes memory b = bytes(text);
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 ch = b[i];
            if (
                ch == "a" || ch == "e" || ch == "i" || ch == "o" || ch == "u" ||
                ch == "A" || ch == "E" || ch == "I" || ch == "O" || ch == "U"
            ) {
                count++;
            }
        }
    }
}
