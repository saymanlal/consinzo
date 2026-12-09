// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract FizzBuzz {
    function fizzBuzz(uint256 n) public pure returns (string memory) {
        if (n % 15 == 0) return "FizzBuzz";
        if (n % 3 == 0) return "Fizz";
        if (n % 5 == 0) return "Buzz";
        return toText(n);
    }

    function toText(uint256 n) internal pure returns (string memory) {
        if (n == 0) return "0";
        uint256 digits = 0;
        for (uint256 t = n; t != 0; t /= 10) digits++;
        bytes memory out = new bytes(digits);
        while (n != 0) {
            digits--;
            out[digits] = bytes1(uint8(48 + (n % 10)));
            n /= 10;
        }
        return string(out);
    }
}
