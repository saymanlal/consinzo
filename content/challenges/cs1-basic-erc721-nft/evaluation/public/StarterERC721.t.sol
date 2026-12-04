// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StarterERC721.sol";

contract StarterERC721Test is Test {
    function testMintApproveTransfer() public {
        StarterERC721 nft = new StarterERC721();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        uint256 id = nft.mint(alice);
        assertEq(nft.ownerOf(id), alice);
        vm.prank(alice);
        nft.approve(bob, id);
        vm.prank(bob);
        nft.transferFrom(alice, bob, id);
        assertEq(nft.ownerOf(id), bob);
        assertEq(nft.balanceOf(alice), 0);
        assertEq(nft.balanceOf(bob), 1);
    }
}
