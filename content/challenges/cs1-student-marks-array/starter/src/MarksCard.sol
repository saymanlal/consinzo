// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MarksCard {
    uint256[5] private marks;

    function setMark(uint256 subjectIndex, uint256 score) external {
        // TODO: check subjectIndex < 5 and score <= 100, then update marks
        revert("NOT_IMPLEMENTED");
    }

    function getMark(uint256 subjectIndex) external view returns (uint256) {
        // TODO: check subjectIndex < 5 and return mark
        revert("NOT_IMPLEMENTED");
    }

    function averageMark() external view returns (uint256) {
        // TODO: return sum of 5 subjects divided by 5
        return 0;
    }
}
