// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/PricePrediction.sol";

contract PricePredictionTest is Test {
    PricePrediction internal game;
    address internal operator = address(0x0FE8);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    uint256 internal constant INTERVAL = 5 minutes;
    uint256 internal constant MIN_BET = 0.01 ether;
    int256 internal constant LOCK_PRICE = 600e8; // BNB at 600 USD, 8 decimals

    function setUp() public {
        game = new PricePrediction(operator, INTERVAL, MIN_BET, 300); // 3% fee
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
        vm.deal(carol, 100 ether);
    }

    receive() external payable {}

    function _start() internal returns (uint256 epoch) {
        vm.prank(operator);
        epoch = game.startRound(LOCK_PRICE);
    }

    function _close(uint256 epoch, int256 price) internal {
        vm.prank(operator);
        game.closeRound(epoch, price);
    }

    function testBetsAreRecorded() public {
        uint256 epoch = _start();
        assertEq(epoch, 1);
        assertEq(game.currentEpoch(), 1);

        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 2 ether}(epoch);

        (PricePrediction.Position pos, uint256 amount, bool claimed) = game.ledger(epoch, alice);
        assertEq(uint256(pos), uint256(PricePrediction.Position.Bull));
        assertEq(amount, 1 ether);
        assertFalse(claimed);

        (pos, amount, ) = game.ledger(epoch, bob);
        assertEq(uint256(pos), uint256(PricePrediction.Position.Bear));
        assertEq(amount, 2 ether);

        (, , , , uint256 bullAmount, uint256 bearAmount, , , bool closed) = game.rounds(epoch);
        assertEq(bullAmount, 1 ether);
        assertEq(bearAmount, 2 ether);
        assertFalse(closed);
        assertEq(address(game).balance, 3 ether);
    }

    function testBetGuards() public {
        vm.prank(alice);
        vm.expectRevert(PricePrediction.RoundNotStarted.selector);
        game.betBull{value: 1 ether}(1);

        uint256 epoch = _start();

        vm.prank(alice);
        vm.expectRevert(PricePrediction.BetTooSmall.selector);
        game.betBull{value: MIN_BET - 1}(epoch);

        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(alice);
        vm.expectRevert(PricePrediction.AlreadyBet.selector);
        game.betBear{value: 1 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL);
        vm.prank(bob);
        vm.expectRevert(PricePrediction.RoundLocked.selector);
        game.betBull{value: 1 ether}(epoch);
    }

    function testBullWinnersShareThePoolAfterFee() public {
        uint256 epoch = _start();
        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(bob);
        game.betBull{value: 3 ether}(epoch);
        vm.prank(carol);
        game.betBear{value: 4 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE + 1);

        // Pool 8 BNB, 3% fee = 0.24 BNB, 7.76 BNB shared 1 : 3.
        assertEq(game.treasuryAmount(), 0.24 ether);

        vm.prank(alice);
        game.claim(epoch);
        vm.prank(bob);
        game.claim(epoch);
        assertEq(alice.balance, 99 ether + 1.94 ether);
        assertEq(bob.balance, 97 ether + 5.82 ether);

        vm.prank(carol);
        vm.expectRevert(PricePrediction.NotWinner.selector);
        game.claim(epoch);
        assertEq(carol.balance, 96 ether);
        assertEq(address(game).balance, 0.24 ether);
    }

    function testTieRefundsEveryoneWithoutFee() public {
        uint256 epoch = _start();
        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(carol);
        game.betBear{value: 4 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE);

        vm.prank(alice);
        game.claim(epoch);
        vm.prank(carol);
        game.claim(epoch);
        assertEq(alice.balance, 100 ether);
        assertEq(carol.balance, 100 ether);
        assertEq(game.treasuryAmount(), 0);
    }

    function testCloseGuardsAndNoDoubleClaim() public {
        uint256 epoch = _start();
        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 1 ether}(epoch);

        vm.prank(operator);
        vm.expectRevert(PricePrediction.TooEarly.selector);
        game.closeRound(epoch, LOCK_PRICE + 5);

        vm.warp(block.timestamp + INTERVAL);
        vm.prank(alice);
        vm.expectRevert(PricePrediction.NotOperator.selector);
        game.closeRound(epoch, LOCK_PRICE + 5);

        _close(epoch, LOCK_PRICE + 5);

        vm.prank(alice);
        game.claim(epoch);
        vm.prank(alice);
        vm.expectRevert(PricePrediction.AlreadyClaimed.selector);
        game.claim(epoch);
        assertEq(alice.balance, 99 ether + 1.94 ether);
    }
}
