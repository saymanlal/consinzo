// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/WalletLedger.sol";

contract WalletLedgerHiddenTest is Test {
    function testHiddenInsufficientAndZeroRevert() public {
        WalletLedger wl = new WalletLedger();
        address alice = address(0xA11CE);
        wl.credit(alice, 50);
        vm.prank(alice);
        vm.expectRevert();
        wl.transferBalance(address(0xB0B), 100);
        vm.prank(alice);
        vm.expectRevert();
        wl.transferBalance(address(0), 10);
    }
}
