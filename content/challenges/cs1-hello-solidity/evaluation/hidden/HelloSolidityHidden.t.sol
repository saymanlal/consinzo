// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/HelloSolidity.sol";

contract HelloSolidityHiddenTest is Test {
    function testHiddenConsistentGreetingAcrossCalls() public {
        HelloSolidity h = new HelloSolidity();
        assertEq(bytes(h.greet()).length, 16);
        assertEq(h.greet(), "Hello, Solidity!");
    }
}
