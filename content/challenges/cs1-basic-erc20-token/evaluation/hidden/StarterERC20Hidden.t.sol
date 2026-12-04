// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StarterERC20.sol";

contract StarterERC20HiddenTest is Test {
    function testHiddenNonOwnerMintAndAllowanceExhaustionRevert() public {
        StarterERC20 tok = new StarterERC20("Learn", "L");
        vm.prank(address(0xBAD));
        vm.expectRevert();
        tok.mint(address(0xBAD), 100);
        address alice = address(0xA11CE);
        tok.mint(alice, 50);
        vm.prank(address(0xB0B));
        vm.expectRevert();
        tok.transferFrom(alice, address(0xB0B), 10);
    }
}
