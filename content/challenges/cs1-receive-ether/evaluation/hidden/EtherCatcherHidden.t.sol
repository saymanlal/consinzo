// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EtherCatcher.sol";

contract EtherCatcherHiddenTest is Test {
    function testHiddenZeroValueReceiveCounts() public {
        EtherCatcher ec = new EtherCatcher();
        (bool ok, ) = address(ec).call("");
        assertTrue(ok);
        assertEq(ec.receiveCalls(), 1);
        assertEq(ec.totalReceived(), 0);
    }
}
