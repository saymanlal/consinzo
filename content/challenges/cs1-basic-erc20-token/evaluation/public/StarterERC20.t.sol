// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StarterERC20.sol";

contract StarterERC20Test is Test {
    function testMintTransferApproveTransferFrom() public {
        StarterERC20 tok = new StarterERC20("LearnToken", "LRN");
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        tok.mint(alice, 1000);
        vm.prank(alice);
        tok.approve(bob, 400);
        vm.prank(bob);
        tok.transferFrom(alice, bob, 250);
        assertEq(tok.balanceOf(alice), 750);
        assertEq(tok.balanceOf(bob), 250);
        assertEq(tok.allowance(alice, bob), 150);
    }
}
