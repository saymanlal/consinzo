// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/LibraryRegistry.sol";

contract LibraryRegistryTest is Test {
    function testBorrowAndReturn() public {
        LibraryRegistry lib = new LibraryRegistry();
        lib.addBook(1, "Mastering EVM");
        address alice = address(0xA11CE);
        vm.prank(alice);
        lib.borrowBook(1);
        assertEq(lib.getBorrower(1), alice);
        vm.prank(alice);
        lib.returnBook(1);
        assertEq(lib.getBorrower(1), address(0));
    }
}
