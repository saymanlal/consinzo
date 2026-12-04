// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/NumberResponder.sol";

contract NumberResponderHiddenTest is Test {
    function testHiddenZeroAndLargeEcho() public {
        NumberResponder nr = new NumberResponder();
        (uint256 a, uint256 b) = nr.doubleAndEcho(0);
        assertEq(a, 0);
        assertEq(b, 0);
        (uint256 c, uint256 d) = nr.doubleAndEcho(500_000);
        assertEq(c, 500_000);
        assertEq(d, 1_000_000);
    }
}
