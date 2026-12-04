// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/LibraryRegistry.sol";

contract LibraryRegistryHiddenTest is Test {
    function testHiddenDoubleBorrowAndWrongReturnRevert() public {
        LibraryRegistry lib = new LibraryRegistry();
        lib.addBook(2, "Zero to Solidity");
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        vm.prank(alice);
        lib.borrowBook(2);
        vm.prank(bob);
        vm.expectRevert();
        lib.borrowBook(2);
        vm.prank(bob);
        vm.expectRevert();
        lib.returnBook(2);
    }
}
