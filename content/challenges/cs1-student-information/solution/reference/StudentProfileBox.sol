// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentProfileBox {
    string private name;
    uint256 private rollNumber;
    bool private enrolled;

    function setStudent(string calldata _name, uint256 _roll, bool _enrolled) external {
        require(bytes(_name).length > 0, "Empty name");
        require(_roll > 0, "Invalid roll");
        name = _name;
        rollNumber = _roll;
        enrolled = _enrolled;
    }

    function getStudent() external view returns (string memory, uint256, bool) {
        return (name, rollNumber, enrolled);
    }
}
