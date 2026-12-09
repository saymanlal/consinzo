// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/DailyCheckIn.sol";

contract DailyCheckInTest is Test {
    DailyCheckIn internal daily;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        daily = new DailyCheckIn();
    }

    function testEventHasExpectedSignature() public {
        assertEq(DailyCheckIn.CheckedIn.selector, keccak256("CheckedIn(address,uint256,uint256)"));
    }

    function testFirstCheckInRecordsStreakAndTime() public {
        vm.warp(1_700_000_000);
        vm.prank(alice);
        daily.checkIn();
        assertEq(daily.streakOf(alice), 1);
        assertEq(daily.lastCheckIn(alice), 1_700_000_000);
    }

    function testStreakIsSeparatePerUser() public {
        vm.prank(alice);
        daily.checkIn();
        vm.prank(alice);
        daily.checkIn();
        vm.prank(bob);
        daily.checkIn();
        assertEq(daily.streakOf(alice), 2);
        assertEq(daily.streakOf(bob), 1);
    }

    function testLastCheckInStoresMostRecentTime() public {
        vm.warp(1_700_000_000);
        vm.prank(alice);
        daily.checkIn();
        vm.warp(1_700_086_400);
        vm.prank(alice);
        daily.checkIn();
        assertEq(daily.lastCheckIn(alice), 1_700_086_400);
        assertEq(daily.streakOf(alice), 2);
    }
}
