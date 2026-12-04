// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/RewardSystem.sol";

contract RewardSystemHiddenTest is Test {
    function testHiddenCustomImplementation() public {
        StandardCalculator calc = new StandardCalculator();
        assertEq(calc.computeBonus(1000), 100);
        PointsDistributor dist = new PointsDistributor(address(calc));
        assertEq(dist.totalAward(0), 0);
    }
}
