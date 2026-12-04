// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract VisibilityBox {
    uint256 public publicCount;
    uint256 private secretCode;

    constructor(uint256 initialCode) {
        secretCode = initialCode;
    }

    function incrementPublic() external {
        publicCount += 1;
    }

    function verifyCode(uint256 attempt) external view returns (bool) {
        return attempt == secretCode;
    }
}
