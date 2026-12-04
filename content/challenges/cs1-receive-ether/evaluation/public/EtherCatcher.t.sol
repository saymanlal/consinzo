// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EtherCatcher.sol";

contract EtherCatcherTest is Test {
    function testReceiveAndFallbackRouting() public {
        EtherCatcher ec = new EtherCatcher();
        address sender = address(0xA11CE);
        vm.deal(sender, 5 ether);
        vm.prank(sender);
        (bool ok1, ) = address(ec).call{value: 1 ether}("");
        assertTrue(ok1);
        assertEq(ec.receiveCalls(), 1);

        vm.prank(sender);
        (bool ok2, ) = address(ec).call{value: 0.5 ether}(hex"12345678");
        assertTrue(ok2);
        assertEq(ec.fallbackCalls(), 1);
        assertEq(ec.totalReceived(), 1.5 ether);
    }
}
