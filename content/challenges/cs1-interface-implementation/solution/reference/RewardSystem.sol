// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IRewardCalculator {
    function computeBonus(uint256 basePoints) external pure returns (uint256);
}

contract StandardCalculator is IRewardCalculator {
    function computeBonus(uint256 basePoints) external pure returns (uint256) {
        return basePoints / 10;
    }
}

contract PointsDistributor {
    IRewardCalculator public calculator;

    constructor(address calcAddr) {
        require(calcAddr != address(0), "Zero calc");
        calculator = IRewardCalculator(calcAddr);
    }

    function totalAward(uint256 basePoints) external view returns (uint256) {
        return basePoints + calculator.computeBonus(basePoints);
    }
}
