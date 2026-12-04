// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/OwnedGreeting.sol";

contract OwnedGreetingHiddenTest is Test {
    function testHiddenBlocksNonOwner() public {
        OwnedGreeting g = new OwnedGreeting("Secure");
        vm.prank(address(0xBAD));
        vm.expectRevert();
        g.updateMessage("Hacked");
        assertEq(g.message(), "Secure");
    }
}
