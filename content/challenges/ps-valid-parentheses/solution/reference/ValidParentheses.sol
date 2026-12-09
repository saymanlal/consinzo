// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract ValidParentheses {
    function isValid(string memory text) public pure returns (bool) {
        bytes memory b = bytes(text);
        bytes memory stack = new bytes(b.length);
        uint256 top = 0;
        for (uint256 i = 0; i < b.length; i++) {
            bytes1 ch = b[i];
            if (ch == "(" || ch == "[" || ch == "{") {
                stack[top] = ch;
                top++;
            } else {
                if (top == 0) return false;
                bytes1 open = stack[top - 1];
                if (
                    (ch == ")" && open != "(") ||
                    (ch == "]" && open != "[") ||
                    (ch == "}" && open != "{")
                ) {
                    return false;
                }
                top--;
            }
        }
        return top == 0;
    }
}
