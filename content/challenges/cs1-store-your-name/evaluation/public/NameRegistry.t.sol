// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/NameRegistry.sol";

contract NameRegistryTest is Test {
    function testInitialAndUpdatedName() public {
        NameRegistry reg = new NameRegistry("Alice");
        assertEq(reg.getName(), "Alice");
        reg.setName("Bob");
        assertEq(reg.getName(), "Bob");
    }
}
