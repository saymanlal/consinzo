// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ModifierGuard.sol";

contract ModifierGuardHiddenTest is Test {
    function testHiddenOldOwnerLostAccessAndZeroRejected() public {
        ModifierGuard mg = new ModifierGuard();
        vm.expectRevert();
        mg.transferOwnership(address(0));
        address bob = address(0xB0B);
        mg.transferOwnership(bob);
        vm.expectRevert();
        mg.setConfig(123);
    }
}
