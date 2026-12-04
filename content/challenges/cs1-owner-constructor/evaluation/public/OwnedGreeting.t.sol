// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/OwnedGreeting.sol";

contract OwnedGreetingTest is Test {
    function testOwnerCanUpdate() public {
        OwnedGreeting g = new OwnedGreeting("Init");
        assertEq(g.owner(), address(this));
        g.updateMessage("Updated");
        assertEq(g.message(), "Updated");
    }
}
