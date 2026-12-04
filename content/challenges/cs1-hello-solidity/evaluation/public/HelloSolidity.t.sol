// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/HelloSolidity.sol";

contract HelloSolidityTest is Test {
    function testGreetReturnsHelloSolidity() public {
        HelloSolidity h = new HelloSolidity();
        assertEq(h.greet(), "Hello, Solidity!");
    }
}
