// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StarterERC721.sol";

contract StarterERC721HiddenTest is Test {
    function testHiddenApprovalClearedAfterTransfer() public {
        StarterERC721 nft = new StarterERC721();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        address spender = address(0x555);
        uint256 id = nft.mint(alice);
        vm.prank(alice);
        nft.approve(spender, id);
        vm.prank(spender);
        nft.transferFrom(alice, bob, id);
        assertEq(nft.getApproved(id), address(0));
        vm.prank(spender);
        vm.expectRevert();
        nft.transferFrom(bob, alice, id);
    }
}
