// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/WalletLedger.sol";

contract WalletLedgerTest is Test {
    function testCreditAndTransfer() public {
        WalletLedger wl = new WalletLedger();
        address alice = address(0xA11CE);
        address bob = address(0xB0B);
        wl.credit(alice, 500);
        vm.prank(alice);
        wl.transferBalance(bob, 150);
        assertEq(wl.balances(alice), 350);
        assertEq(wl.balances(bob), 150);
    }
}
