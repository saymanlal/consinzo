// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentProfileBox {
    string private name;
    uint256 private rollNumber;
    bool private enrolled;

    function setStudent(string calldata _name, uint256 _roll, bool _enrolled) external {
        // TODO: validate non-empty name & roll > 0, then save state
        revert("NOT_IMPLEMENTED");
    }

    function getStudent() external view returns (string memory, uint256, bool) {
        return ("", 0, false);
    }
}
