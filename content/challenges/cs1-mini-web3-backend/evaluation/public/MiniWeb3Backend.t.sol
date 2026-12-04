// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/MiniWeb3Backend.sol";

contract MiniWeb3BackendTest is Test {
    function testJoinAndWithdrawTreasury() public {
        MiniWeb3Backend app = new MiniWeb3Backend(0.1 ether);
        address alice = address(0xA11CE);
        address vault = address(0xCAFE);
        vm.deal(alice, 1 ether);
        vm.prank(alice);
        app.join{value: 0.1 ether}("alice.eth");
        (string memory h, , bool act) = app.members(alice);
        assertEq(h, "alice.eth");
        assertTrue(act);
        app.withdrawTreasury(payable(vault), 0.1 ether);
        assertEq(vault.balance, 0.1 ether);
    }
}
