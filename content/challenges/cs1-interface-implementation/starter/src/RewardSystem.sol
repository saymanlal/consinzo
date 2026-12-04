// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IRewardCalculator {
    function computeBonus(uint256 basePoints) external pure returns (uint256);
}

contract StandardCalculator is IRewardCalculator {
    function computeBonus(uint256 basePoints) external pure returns (uint256) {
        // TODO: return 10% bonus (basePoints / 10)
        return 0;
    }
}

contract PointsDistributor {
    IRewardCalculator public calculator;

    constructor(address calcAddr) {
        require(calcAddr != address(0), "Zero calc");
        calculator = IRewardCalculator(calcAddr);
    }

    function totalAward(uint256 basePoints) external view returns (uint256) {
        // TODO: return basePoints + calculator.computeBonus(basePoints)
        return 0;
    }
}
