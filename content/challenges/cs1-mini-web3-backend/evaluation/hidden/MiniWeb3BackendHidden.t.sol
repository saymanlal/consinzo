// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/MiniWeb3Backend.sol";

contract MiniWeb3BackendHiddenTest is Test {
    function testHiddenPauseAndAuthChecks() public {
        MiniWeb3Backend app = new MiniWeb3Backend(0.5 ether);
        app.setPaused(true);
        address alice = address(0xA11CE);
        vm.deal(alice, 2 ether);
        vm.prank(alice);
        vm.expectRevert();
        app.join{value: 0.5 ether}("paused");
        app.setPaused(false);
        vm.prank(alice);
        app.join{value: 0.5 ether}("alice");
        vm.prank(address(0xBAD));
        vm.expectRevert();
        app.withdrawTreasury(payable(address(0xBAD)), 0.5 ether);
    }
}
