// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract VisibilityBox {
    uint256 public publicCount;
    uint256 private secretCode;

    constructor(uint256 initialCode) {
        // TODO: initialize secretCode
    }

    function incrementPublic() external {
        // TODO: increment publicCount
        revert("NOT_IMPLEMENTED");
    }

    function verifyCode(uint256 attempt) external view returns (bool) {
        // TODO: return true when attempt == secretCode
        return false;
    }
}
