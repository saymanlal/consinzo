// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/OverflowSale.sol";

contract HiddenSaleToken {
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

/// Buyer contract that tries to claim again while it is receiving its BNB refund.
contract ReentrantClaimer {
    OverflowSale internal immutable sale;
    uint256 public reentryAttempts;
    uint256 public reentrySuccesses;

    constructor(OverflowSale sale_) {
        sale = sale_;
    }

    function commit() external payable {
        sale.deposit{value: msg.value}();
    }

    function claim() external {
        sale.claim();
    }

    receive() external payable {
        if (reentryAttempts < 3) {
            reentryAttempts++;
            (bool ok, ) = address(sale).call(abi.encodeCall(OverflowSale.claim, ()));
            if (ok) reentrySuccesses++;
        }
    }
}

/// Buyer contract that cannot receive BNB.
contract RefundRejector {
    function commit(OverflowSale sale) external payable {
        sale.deposit{value: msg.value}();
    }

    function claim(OverflowSale sale) external {
        sale.claim();
    }
}

contract OverflowSaleHiddenTest is Test {
    HiddenSaleToken internal token;
    OverflowSale internal sale;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant START = T0 + 10 minutes;
    uint256 internal constant END = T0 + 3 days;
    uint256 internal constant TARGET = 100 ether;
    uint256 internal constant TOKENS = 500_000 ether; // 5,000 tokens per BNB

    receive() external payable {}

    function setUp() public {
        vm.warp(T0);
        token = new HiddenSaleToken();
        sale = new OverflowSale(IBEP20(address(token)), TARGET, TOKENS, START, END);
        token.mint(address(sale), TOKENS);
        vm.deal(alice, 1_000 ether);
        vm.deal(bob, 1_000 ether);
        vm.deal(carol, 1_000 ether);
        vm.deal(address(this), 1_000 ether);
    }

    function testHiddenExactlyAtTargetIsNotAnOverflow() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 60 ether}();
        vm.prank(bob);
        sale.deposit{value: 40 ether}();

        (uint256 tokens, uint256 refund) = sale.allocationOf(bob);
        assertEq(tokens, 200_000 ether);
        assertEq(refund, 0);

        vm.warp(END);
        vm.prank(alice);
        sale.claim();
        vm.prank(bob);
        sale.claim();
        uint256 before = address(this).balance;
        sale.withdrawRaised();

        assertEq(address(this).balance - before, 100 ether);
        assertEq(token.balanceOf(address(this)), 0);
        assertEq(token.balanceOf(address(sale)), 0);
        assertEq(address(sale).balance, 0);
        assertEq(bob.balance, 960 ether);
    }

    function testHiddenRepeatedDepositsAddUp() public {
        vm.warp(START + 1);
        vm.prank(alice);
        sale.deposit{value: 5 ether}();
        vm.warp(END - 1); // last second of the sale
        vm.prank(alice);
        sale.deposit{value: 7 ether}();
        assertEq(sale.committed(alice), 12 ether);
        assertEq(sale.totalCommitted(), 12 ether);

        (uint256 tokens, uint256 refund) = sale.allocationOf(alice);
        assertEq(tokens, 60_000 ether);
        assertEq(refund, 0);

        (tokens, refund) = sale.allocationOf(carol);
        assertEq(tokens, 0);
        assertEq(refund, 0);
    }

    function testHiddenRoundingNeverLeavesTheSaleShort() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 70 ether + 1}();
        vm.prank(bob);
        sale.deposit{value: 50 ether + 2}();
        vm.prank(carol);
        sale.deposit{value: 31 ether + 4}();
        vm.warp(END);

        // The owner goes first and takes the full target.
        uint256 before = address(this).balance;
        sale.withdrawRaised();
        assertEq(address(this).balance - before, TARGET);
        assertEq(token.balanceOf(address(this)), 0);

        // Every buyer can still claim.
        vm.prank(carol);
        sale.claim();
        vm.prank(alice);
        sale.claim();
        vm.prank(bob);
        sale.claim();

        uint256 refunded = (alice.balance + bob.balance + carol.balance) - (3_000 ether - 151 ether - 7);
        assertLe(refunded, 51 ether + 7);
        assertGe(refunded, 51 ether + 7 - 3);
        assertLt(address(sale).balance, 4);

        uint256 distributed = token.balanceOf(alice) + token.balanceOf(bob) + token.balanceOf(carol);
        assertLe(distributed, TOKENS);
        assertGe(distributed, TOKENS - 3);
    }

    function testHiddenLargeOverflowMath() public {
        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 900 ether}();
        vm.prank(bob);
        sale.deposit{value: 100 ether}();
        // 10x oversubscribed: each buyer uses 10% of their BNB.

        (uint256 tokens, uint256 refund) = sale.allocationOf(alice);
        assertEq(tokens, 450_000 ether);
        assertEq(refund, 810 ether);
        (tokens, refund) = sale.allocationOf(bob);
        assertEq(tokens, 50_000 ether);
        assertEq(refund, 90 ether);

        vm.warp(END + 30 days);
        vm.prank(bob);
        sale.claim();
        assertEq(bob.balance, 990 ether);
        assertEq(token.balanceOf(bob), 50_000 ether);

        // Claiming does not change what the others get.
        (tokens, refund) = sale.allocationOf(alice);
        assertEq(tokens, 450_000 ether);
        assertEq(refund, 810 ether);
    }

    function testHiddenReentrantClaimIsPaidOnce() public {
        ReentrantClaimer bot = new ReentrantClaimer(sale);
        vm.warp(START);
        bot.commit{value: 100 ether}();
        vm.prank(alice);
        sale.deposit{value: 300 ether}();
        // 4x oversubscribed: the bot is owed 125,000 tokens and a 75 BNB refund.

        vm.warp(END);
        bot.claim();

        assertGt(bot.reentryAttempts(), 0);
        assertEq(bot.reentrySuccesses(), 0);
        assertEq(address(bot).balance, 75 ether);
        assertEq(token.balanceOf(address(bot)), 125_000 ether);

        vm.prank(alice);
        sale.claim();
        assertEq(alice.balance, 925 ether);
        sale.withdrawRaised();
        assertEq(address(sale).balance, 0);
    }

    function testHiddenFailedRefundRevertsTheWholeClaim() public {
        RefundRejector buyer = new RefundRejector();
        vm.warp(START);
        buyer.commit{value: 150 ether}(sale);
        vm.prank(alice);
        sale.deposit{value: 50 ether}();
        vm.warp(END);

        vm.expectRevert(OverflowSale.TransferFailed.selector);
        buyer.claim(sale);
        assertFalse(sale.claimed(address(buyer)));
        assertEq(token.balanceOf(address(buyer)), 0);

        // Other buyers are not affected.
        vm.prank(alice);
        sale.claim();
        assertEq(token.balanceOf(alice), 125_000 ether);
        assertEq(alice.balance, 975 ether);
    }

    function testHiddenSaleWithNoBuyersReturnsAllTokens() public {
        vm.warp(END);
        uint256 before = address(this).balance;
        sale.withdrawRaised();
        assertEq(address(this).balance, before);
        assertEq(token.balanceOf(address(this)), TOKENS);
        assertEq(token.balanceOf(address(sale)), 0);

        vm.prank(alice);
        vm.expectRevert(OverflowSale.NothingToClaim.selector);
        sale.claim();
    }

    function testHiddenWindowBoundaries() public {
        vm.warp(START - 1);
        vm.prank(alice);
        vm.expectRevert(OverflowSale.SaleNotStarted.selector);
        sale.deposit{value: 1 ether}();

        vm.warp(START);
        vm.prank(alice);
        sale.deposit{value: 1 ether}();

        vm.warp(END - 1);
        vm.prank(alice);
        vm.expectRevert(OverflowSale.SaleNotEnded.selector);
        sale.claim();
        vm.expectRevert(OverflowSale.SaleNotEnded.selector);
        sale.withdrawRaised();

        vm.warp(END);
        vm.prank(alice);
        sale.claim(); // claims open exactly at endTime
        assertEq(token.balanceOf(alice), 5_000 ether);
    }
}
