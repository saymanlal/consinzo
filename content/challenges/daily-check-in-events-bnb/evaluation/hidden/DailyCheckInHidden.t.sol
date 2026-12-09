// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/DailyCheckIn.sol";

contract DailyCheckInHiddenTest is Test {
    function testHiddenOtherUsersAreUntouched() public {
        DailyCheckIn daily = new DailyCheckIn();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        vm.warp(1_750_000_000);
        for (uint256 i = 0; i < 3; i++) {
            vm.prank(alice);
            daily.checkIn();
        }
        assertEq(daily.streakOf(alice), 3);
        assertEq(daily.streakOf(bob), 0);
        assertEq(daily.lastCheckIn(bob), 0);
        assertEq(daily.streakOf(address(this)), 0);

        vm.warp(1_750_000_500);
        vm.prank(bob);
        daily.checkIn();
        assertEq(daily.lastCheckIn(alice), 1_750_000_000);
        assertEq(daily.lastCheckIn(bob), 1_750_000_500);
    }

    function testHiddenSameBlockCheckInsBothCount() public {
        DailyCheckIn daily = new DailyCheckIn();
        vm.warp(1_800_000_000);
        daily.checkIn();
        daily.checkIn();
        assertEq(daily.streakOf(address(this)), 2);
        assertEq(daily.lastCheckIn(address(this)), 1_800_000_000);
    }
}
