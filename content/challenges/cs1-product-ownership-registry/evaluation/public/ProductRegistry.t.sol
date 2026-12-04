// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ProductRegistry.sol";

contract ProductRegistryTest is Test {
    function testRegisterAndTransferProvenance() public {
        ProductRegistry reg = new ProductRegistry();
        bytes32 sn = keccak256("HW-SN-001");
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        reg.registerItem(sn, "Ledger Nano", alice);
        vm.prank(alice);
        reg.transferOwnership(sn, bob);
        (, , address cur, uint256 cnt, bool ok) = reg.items(sn);
        assertTrue(ok);
        assertEq(cur, bob);
        assertEq(cnt, 1);
    }
}
