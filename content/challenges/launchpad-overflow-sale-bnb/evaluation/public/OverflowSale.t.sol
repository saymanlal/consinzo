// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/OverflowSale.sol";

/// Minimal BEP-20 used as the token being sold.
contract SaleTokenMock {
    mapping(address => uint256) public balanceOf;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract OverflowSaleTest is Test {
    SaleTokenMock internal token;
    OverflowSale internal sale;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant START = T0 + 1 hours;
    uint256 internal constant END = T0 + 25 hours;
    uint256 internal constant TARGET = 100 ether; // BNB to raise
    uint256 internal constant TOKENS = 1_000_000 ether; // 10,000 tokens per BNB

    // The test contract is the sale owner and must be able to receive the raised BNB.
    receive() external payable {}

    function setUp() public {
        vm.warp(T0);
        token = new SaleTokenMock();
        sale = new OverflowSale(IBEP20(address(token)), TARGET, TOKENS, START, END);
        token.mint(address(sale), TOKENS);
        vm.deal(alice, 1_000 ether);
        vm.deal(bob, 1_000 ether);
        vm.deal(carol, 1_000 ether);
    }

    function testDepositOnlyInsideTheSaleWindow() public {
        vm.prank(alice);
        vm.expectRevert(OverflowSale.SaleNotStarted.selector);
        sale.deposit{value: 1 ether}();

        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 30 ether}();
        assertEq(sale.committed(alice), 30 ether);
        assertEq(sale.totalCommitted(), 30 ether);
        assertEq(address(sale).balance, 30 ether);

        vm.prank(alice);
        vm.expectRevert(OverflowSale.ZeroAmount.selector);
        sale.deposit{value: 0}();

        vm.warp(END);
        vm.prank(bob);
        vm.expectRevert(OverflowSale.SaleEnded.selector);
        sale.deposit{value: 1 ether}();
    }

    function testUndersubscribedSaleHasNoRefund() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 30 ether}();
        vm.prank(bob);
        sale.deposit{value: 20 ether}();

        (uint256 tokens, uint256 refund) = sale.allocationOf(alice);
        assertEq(tokens, 300_000 ether);
        assertEq(refund, 0);

        vm.warp(END);
        vm.prank(alice);
        sale.claim();
        assertEq(token.balanceOf(alice), 300_000 ether);
        assertEq(alice.balance, 970 ether);
    }

    function testOversubscribedSaleSharesTokensAndRefunds() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 150 ether}();
        vm.prank(bob);
        sale.deposit{value: 50 ether}();
        // 200 BNB committed for a 100 BNB target: everyone gets half of what they asked for.

        (uint256 tokens, uint256 refund) = sale.allocationOf(alice);
        assertEq(tokens, 750_000 ether);
        assertEq(refund, 75 ether);

        vm.warp(END);
        vm.prank(alice);
        sale.claim();
        vm.prank(bob);
        sale.claim();

        assertEq(token.balanceOf(alice), 750_000 ether);
        assertEq(token.balanceOf(bob), 250_000 ether);
        assertEq(alice.balance, 1_000 ether - 75 ether);
        assertEq(bob.balance, 1_000 ether - 25 ether);
        assertEq(address(sale).balance, TARGET);
    }

    function testClaimRules() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 10 ether}();

        vm.prank(alice);
        vm.expectRevert(OverflowSale.SaleNotEnded.selector);
        sale.claim();

        vm.warp(END);
        vm.prank(carol);
        vm.expectRevert(OverflowSale.NothingToClaim.selector);
        sale.claim();

        vm.prank(alice);
        sale.claim();
        assertTrue(sale.claimed(alice));
        vm.prank(alice);
        vm.expectRevert(OverflowSale.AlreadyClaimed.selector);
        sale.claim();
        assertEq(token.balanceOf(alice), 100_000 ether);
    }

    function testOwnerWithdrawsRaisedBnbAndUnsoldTokens() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 40 ether}();

        vm.expectRevert(OverflowSale.SaleNotEnded.selector);
        sale.withdrawRaised();

        vm.warp(END);
        vm.prank(alice);
        vm.expectRevert(OverflowSale.NotOwner.selector);
        sale.withdrawRaised();

        uint256 before = address(this).balance;
        sale.withdrawRaised();
        assertEq(address(this).balance - before, 40 ether);
        assertEq(token.balanceOf(address(this)), 600_000 ether); // 60% of the tokens were not sold
        assertTrue(sale.raisedWithdrawn());

        vm.expectRevert(OverflowSale.AlreadyWithdrawn.selector);
        sale.withdrawRaised();
    }
}
