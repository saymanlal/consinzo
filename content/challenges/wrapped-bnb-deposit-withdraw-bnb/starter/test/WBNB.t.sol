// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/WBNB.sol";

contract WBNBTest is Test {
    WBNB internal wbnb;
    address internal alice = address(0xA11CE);

    function setUp() public {
        wbnb = new WBNB();
        vm.deal(alice, 10 ether);
    }

    function testDepositCreditsSender() public {
        vm.prank(alice);
        wbnb.deposit{value: 2 ether}();
        assertEq(wbnb.balanceOf(alice), 2 ether);
        assertEq(alice.balance, 8 ether);
        assertEq(address(wbnb).balance, 2 ether);
    }

    function testPlainBNBTransferCreditsSender() public {
        vm.prank(alice);
        (bool ok, ) = address(wbnb).call{value: 1.5 ether}("");
        assertTrue(ok, "plain BNB transfer must be accepted");
        assertEq(wbnb.balanceOf(alice), 1.5 ether);
    }

    function testWithdrawReturnsExactBNB() public {
        vm.prank(alice);
        wbnb.deposit{value: 3 ether}();

        vm.prank(alice);
        wbnb.withdraw(1 ether);

        assertEq(wbnb.balanceOf(alice), 2 ether);
        assertEq(alice.balance, 8 ether);
        assertEq(address(wbnb).balance, 2 ether);
    }

    function testWithdrawMoreThanBalanceReverts() public {
        vm.prank(alice);
        wbnb.deposit{value: 1 ether}();

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(WBNB.InsufficientBalance.selector, 1 ether, 1 ether + 1)
        );
        wbnb.withdraw(1 ether + 1);
    }
}
