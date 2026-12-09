// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/LuckyDraw.sol";

/// Buys one ticket, then recomputes the "random" number from public block data and only
/// triggers the draw in a block where its own ticket wins.
contract DrawSniper {
    LuckyDraw internal immutable lottery;

    constructor(LuckyDraw lottery_) {
        lottery = lottery_;
    }

    function buy() external payable {
        lottery.buyTicket{value: msg.value}();
    }

    function snipe() external returns (bool won) {
        uint256 count = lottery.playerCount();
        uint256 index = uint256(
            keccak256(abi.encodePacked(block.timestamp, block.number, address(this), count))
        ) % count;
        if (lottery.players(index) != address(this)) return false;

        (bool ok, ) = address(lottery).call(abi.encodeCall(LuckyDraw.draw, (bytes32(0))));
        if (!ok) return false;
        if (lottery.winner() != address(this)) return false;
        lottery.claimPrize();
        return true;
    }

    receive() external payable {}
}

contract LuckyDrawHiddenTest is Test {
    LuckyDraw internal lottery;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);
    address internal dave = address(0xDA7E);
    address internal mallory = address(0xBAD);

    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant PRICE = 0.25 ether;
    uint256 internal constant SALES_END = T0 + 2 hours;
    bytes32 internal constant SECRET = keccak256("hidden suite secret 7731");

    function setUp() public {
        vm.warp(T0);
        lottery = _deploy();
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
        vm.deal(carol, 10 ether);
        vm.deal(dave, 10 ether);
        vm.deal(mallory, 10 ether);
        vm.deal(address(this), 10 ether);
    }

    function _deploy() internal returns (LuckyDraw) {
        return new LuckyDraw(keccak256(abi.encodePacked(SECRET)), PRICE, SALES_END);
    }

    function _sellFour(LuckyDraw target) internal {
        vm.prank(alice);
        target.buyTicket{value: PRICE}();
        vm.prank(bob);
        target.buyTicket{value: PRICE}();
        vm.prank(carol);
        target.buyTicket{value: PRICE}();
        vm.prank(dave);
        target.buyTicket{value: PRICE}();
    }

    function _playerAt(uint256 index) internal view returns (address) {
        if (index == 0) return alice;
        if (index == 1) return bob;
        if (index == 2) return carol;
        return dave;
    }

    function testHiddenSniperCannotPickItsWinningBlock() public {
        _sellFour(lottery);
        DrawSniper bot = new DrawSniper(lottery);
        bot.buy{value: PRICE}();
        assertEq(lottery.playerCount(), 5);

        // The bot checks 60 different blocks and fires in the first one it would win.
        bool won;
        for (uint256 i = 0; i < 60 && !won; i++) {
            vm.warp(SALES_END + i * 3);
            vm.roll(2_000 + i);
            won = bot.snipe();
        }

        assertFalse(won, "the draw must not be triggerable without the secret");
        assertFalse(lottery.drawn());
        assertEq(address(bot).balance, 0);
        assertEq(address(lottery).balance, 5 * PRICE);

        // The honest reveal still works afterwards.
        lottery.draw(SECRET);
        uint256 index = uint256(keccak256(abi.encodePacked(SECRET, uint256(5)))) % 5;
        address expected = index == 4 ? address(bot) : _playerAt(index);
        assertEq(lottery.winner(), expected);
    }

    function testHiddenGuessesAreRejected() public {
        _sellFour(lottery);
        vm.warp(SALES_END + 1);

        vm.prank(mallory);
        vm.expectRevert(LuckyDraw.InvalidReveal.selector);
        lottery.draw(bytes32(0));

        // The commitment is public. Sending it back is not a reveal.
        bytes32 publicCommitment = lottery.commitment();
        vm.prank(mallory);
        vm.expectRevert(LuckyDraw.InvalidReveal.selector);
        lottery.draw(publicCommitment);

        vm.prank(mallory);
        vm.expectRevert(LuckyDraw.InvalidReveal.selector);
        lottery.draw(bytes32(uint256(SECRET) + 1));

        assertFalse(lottery.drawn());
        assertEq(lottery.winner(), address(0));
    }

    function testHiddenWinnerIgnoresBlockAndCaller() public {
        LuckyDraw second = _deploy();
        _sellFour(lottery);
        _sellFour(second);

        vm.warp(SALES_END);
        vm.roll(5_000);
        lottery.draw(SECRET);

        vm.warp(SALES_END + 9 hours + 17);
        vm.roll(91_234);
        vm.prank(mallory); // anyone may submit the reveal once the secret is known
        second.draw(SECRET);

        assertEq(lottery.winner(), second.winner());
        uint256 index = uint256(keccak256(abi.encodePacked(SECRET, uint256(4)))) % 4;
        assertEq(lottery.winner(), _playerAt(index));
    }

    function testHiddenTicketCountChangesTheSeed() public {
        _sellFour(lottery);
        vm.prank(alice);
        lottery.buyTicket{value: PRICE}();
        vm.prank(bob);
        lottery.buyTicket{value: PRICE}();
        vm.prank(bob);
        lottery.buyTicket{value: PRICE}();
        assertEq(lottery.ticketsOf(bob), 3);

        vm.warp(SALES_END + 100);
        lottery.draw(SECRET);
        uint256 index = uint256(keccak256(abi.encodePacked(SECRET, uint256(7)))) % 7;
        address expected = index < 4 ? _playerAt(index) : index == 4 ? alice : bob;
        assertEq(lottery.winner(), expected);

        vm.expectRevert(LuckyDraw.AlreadyDrawn.selector);
        lottery.draw(SECRET);
    }

    function testHiddenPrizeIsPaidOnce() public {
        _sellFour(lottery);
        vm.warp(SALES_END);

        vm.prank(alice);
        vm.expectRevert(LuckyDraw.NotDrawn.selector);
        lottery.claimPrize();

        lottery.draw(SECRET);
        address winner = lottery.winner();
        vm.prank(winner);
        lottery.claimPrize();
        assertEq(winner.balance, 10 ether + 3 * PRICE);
        assertTrue(lottery.prizeClaimed());

        vm.prank(winner);
        vm.expectRevert(LuckyDraw.AlreadyClaimed.selector);
        lottery.claimPrize();

        // No refunds after a successful draw.
        vm.warp(SALES_END + 2 days);
        vm.prank(alice);
        vm.expectRevert(LuckyDraw.AlreadyDrawn.selector);
        lottery.refund();
    }

    function testHiddenSalesAndRevealWindows() public {
        vm.warp(SALES_END - 1);
        vm.prank(alice);
        lottery.buyTicket{value: PRICE}();

        vm.expectRevert(LuckyDraw.SalesStillOpen.selector);
        lottery.draw(SECRET);

        vm.warp(SALES_END);
        vm.prank(bob);
        vm.expectRevert(LuckyDraw.SalesClosed.selector);
        lottery.buyTicket{value: PRICE}();

        vm.prank(alice);
        vm.expectRevert(LuckyDraw.RevealWindowOpen.selector);
        lottery.refund();

        vm.warp(SALES_END + 1 days - 1);
        lottery.draw(SECRET); // last second of the reveal window
        assertEq(lottery.winner(), alice);
    }

    function testHiddenRefundsAfterMissedReveal() public {
        _sellFour(lottery);
        vm.prank(alice);
        lottery.buyTicket{value: PRICE}();

        vm.warp(SALES_END + 1 days);
        vm.expectRevert(LuckyDraw.RevealWindowClosed.selector);
        lottery.draw(SECRET);

        vm.prank(alice);
        lottery.refund();
        assertEq(alice.balance, 10 ether);
        vm.prank(alice);
        vm.expectRevert(LuckyDraw.NothingToRefund.selector);
        lottery.refund();

        vm.prank(mallory);
        vm.expectRevert(LuckyDraw.NothingToRefund.selector);
        lottery.refund();

        vm.prank(bob);
        lottery.refund();
        assertEq(bob.balance, 10 ether);
        assertEq(address(lottery).balance, 2 * PRICE);
    }

    function testHiddenDrawWithoutPlayersReverts() public {
        vm.warp(SALES_END);
        vm.expectRevert(LuckyDraw.NoPlayers.selector);
        lottery.draw(SECRET);
    }
}
