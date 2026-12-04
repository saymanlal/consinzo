// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/NameRegistry.sol";

contract NameRegistryHiddenTest is Test {
    function testHiddenRejectsEmptyName() public {
        NameRegistry reg = new NameRegistry("Satoshi");
        vm.expectRevert();
        reg.setName("");
        assertEq(reg.getName(), "Satoshi");
    }
}
