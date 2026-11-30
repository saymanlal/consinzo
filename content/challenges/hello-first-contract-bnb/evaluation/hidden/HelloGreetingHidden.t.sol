// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/HelloGreeting.sol";

contract HelloGreetingHiddenTest is Test {
    function testHiddenRejectsEmptyGreeting() public {
        HelloGreeting g = new HelloGreeting();
        vm.expectRevert();
        g.setGreeting("");
    }
}
