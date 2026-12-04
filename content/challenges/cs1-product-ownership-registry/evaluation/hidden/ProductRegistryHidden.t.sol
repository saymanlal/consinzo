// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ProductRegistry.sol";

contract ProductRegistryHiddenTest is Test {
    function testHiddenBlocksNonOwnerTransfer() public {
        ProductRegistry reg = new ProductRegistry();
        bytes32 sn = keccak256("SN-2");
        address alice = address(0xA11CE);
        reg.registerItem(sn, "Watch", alice);
        vm.prank(address(0xBAD));
        vm.expectRevert();
        reg.transferOwnership(sn, address(0xBAD));
    }
}
