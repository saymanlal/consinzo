// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/RewardSystem.sol";

contract RewardSystemTest is Test {
    function testInterfaceCall() public {
        StandardCalculator calc = new StandardCalculator();
        PointsDistributor dist = new PointsDistributor(address(calc));
        assertEq(dist.totalAward(200), 220);
    }
}
