// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MarksCard {
    uint256[5] private marks;

    function setMark(uint256 subjectIndex, uint256 score) external {
        require(subjectIndex < 5, "Invalid subject");
        require(score <= 100, "Max 100");
        marks[subjectIndex] = score;
    }

    function getMark(uint256 subjectIndex) external view returns (uint256) {
        require(subjectIndex < 5, "Invalid subject");
        return marks[subjectIndex];
    }

    function averageMark() external view returns (uint256) {
        uint256 sum;
        for (uint256 i = 0; i < 5; i++) {
            sum += marks[i];
        }
        return sum / 5;
    }
}
