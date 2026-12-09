// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/LuckyDraw.sol";

contract LuckyDrawTest is Test {
    LuckyDraw internal lottery;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);
    address internal mallory = address(0xBAD);

    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant PRICE = 0.1 ether;
    uint256 internal constant SALES_END = T0 + 1 hours;
    bytes32 internal constant SECRET = keccak256("only the operator knows this");

    function setUp() public {
        vm.warp(T0);
        // The operator publishes only the hash of the secret.
        lottery = new LuckyDraw(keccak256(abi.encodePacked(SECRET)), PRICE, SALES_END);
        vm.deal(alice, 1 ether);
        vm.deal(bob, 1 ether);
        vm.deal(carol, 1 ether);
        vm.deal(mallory, 1 ether);
    }

    function _sellThreeTickets() internal {
        vm.prank(alice);
        lottery.buyTicket{value: PRICE}();
        vm.prank(bob);
        lottery.buyTicket{value: PRICE}();
        vm.prank(carol);
        lottery.buyTicket{value: PRICE}();
    }

    function testBuyTicket() public {
        _sellThreeTickets();
        assertEq(lottery.playerCount(), 3);
        assertEq(lottery.players(1), bob);
        assertEq(lottery.ticketsOf(alice), 1);
        assertEq(address(lottery).balance, 3 * PRICE);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(LuckyDraw.WrongPrice.selector, PRICE - 1, PRICE));
        lottery.buyTicket{value: PRICE - 1}();
    }

    function testCannotDrawWhileSalesAreOpen() public {
        _sellThreeTickets();
        vm.expectRevert(LuckyDraw.SalesStillOpen.selector);
        lottery.draw(SECRET);
    }

    function testDrawWithWrongSecretReverts() public {
        _sellThreeTickets();
        vm.warp(SALES_END);

        vm.prank(mallory);
        vm.expectRevert(LuckyDraw.InvalidReveal.selector);
        lottery.draw(keccak256("a guess"));
        assertFalse(lottery.drawn());
    }

    function testDrawUsesTheRevealedSecret() public {
        _sellThreeTickets();
        vm.warp(SALES_END + 5 minutes);
        lottery.draw(SECRET);

        uint256 index = uint256(keccak256(abi.encodePacked(SECRET, uint256(3)))) % 3;
        address expected = index == 0 ? alice : index == 1 ? bob : carol;
        assertTrue(lottery.drawn());
        assertEq(lottery.winner(), expected, "winner must come from the secret and the ticket count");
    }

    function testWinnerClaimsThePot() public {
        _sellThreeTickets();
        vm.warp(SALES_END);
        lottery.draw(SECRET);
        address winner = lottery.winner();

        vm.prank(mallory);
        vm.expectRevert(LuckyDraw.NotWinner.selector);
        lottery.claimPrize();

        vm.prank(winner);
        lottery.claimPrize();
        assertEq(winner.balance, 1 ether - PRICE + 3 * PRICE);
        assertEq(address(lottery).balance, 0);
    }

    function testRefundWhenOperatorNeverReveals() public {
        _sellThreeTickets();
        vm.warp(SALES_END + 1 days);

        vm.expectRevert(LuckyDraw.RevealWindowClosed.selector);
        lottery.draw(SECRET);

        vm.prank(alice);
        lottery.refund();
        assertEq(alice.balance, 1 ether);
        assertEq(lottery.ticketsOf(alice), 0);
    }
}
