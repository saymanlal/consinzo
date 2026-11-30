// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/HelloGreeting.sol";

contract HelloGreetingTest is Test {
    function testInitialGreeting() public {
        HelloGreeting g = new HelloGreeting();
        assertEq(g.getGreeting(), "Hello, Web3!");
    }

    function testUpdatesGreeting() public {
        HelloGreeting g = new HelloGreeting();
        g.setGreeting("GM BNB!");
        assertEq(g.getGreeting(), "GM BNB!");
    }
}
