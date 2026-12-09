// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/PricePrediction.sol";

/// Tries to collect its winnings twice by calling claim() again while being paid.
contract ReentrantClaimer {
    PricePrediction internal game;
    uint256 internal epoch;
    uint256 public reentryAttempts;
    bool public reentrySucceeded;

    constructor(PricePrediction game_) {
        game = game_;
    }

    function bet(uint256 epoch_) external payable {
        epoch = epoch_;
        game.betBull{value: msg.value}(epoch_);
    }

    function claim() external {
        game.claim(epoch);
    }

    receive() external payable {
        if (reentryAttempts == 0) {
            reentryAttempts = 1;
            (bool ok, ) = address(game).call(abi.encodeWithSelector(PricePrediction.claim.selector, epoch));
            reentrySucceeded = ok;
        }
    }
}

contract PricePredictionHiddenTest is Test {
    PricePrediction internal game;
    address internal operator = address(0x0FE8);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);
    address internal dave = address(0xDA7E);

    uint256 internal constant INTERVAL = 5 minutes;
    uint256 internal constant MIN_BET = 0.01 ether;
    uint256 internal constant BUFFER = 1 hours;
    int256 internal constant LOCK_PRICE = 600e8;

    function setUp() public {
        game = new PricePrediction(operator, INTERVAL, MIN_BET, 300);
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
        vm.deal(carol, 100 ether);
        vm.deal(dave, 100 ether);
    }

    receive() external payable {}

    function _start(int256 price) internal returns (uint256 epoch) {
        vm.prank(operator);
        epoch = game.startRound(price);
    }

    function _close(uint256 epoch, int256 price) internal {
        vm.prank(operator);
        game.closeRound(epoch, price);
    }

    function testHiddenConstructorStoresSettings() public {
        assertEq(game.owner(), address(this));
        assertEq(game.operator(), operator);
        assertEq(game.intervalSeconds(), INTERVAL);
        assertEq(game.minBet(), MIN_BET);
        assertEq(game.treasuryFeeBps(), 300);
        assertEq(game.currentEpoch(), 0);
    }

    function testHiddenBearWinnersWithNegativePrices() public {
        uint256 epoch = _start(-50);
        vm.prank(alice);
        game.betBull{value: 6 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 1 ether}(epoch);
        vm.prank(carol);
        game.betBear{value: 1 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL + 10);
        _close(epoch, -51);

        (, , int256 lockPrice, int256 closePrice, , , uint256 base, uint256 reward, bool closed) = game.rounds(epoch);
        assertEq(lockPrice, int256(-50));
        assertEq(closePrice, int256(-51));
        assertEq(base, 2 ether);
        assertEq(reward, 7.76 ether);
        assertTrue(closed);

        vm.prank(bob);
        game.claim(epoch);
        vm.prank(carol);
        game.claim(epoch);
        assertEq(bob.balance, 99 ether + 3.88 ether);
        assertEq(carol.balance, 99 ether + 3.88 ether);

        vm.prank(alice);
        vm.expectRevert(PricePrediction.NotWinner.selector);
        game.claim(epoch);
    }

    function testHiddenNoWinnersSendsPoolToTreasury() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 2 ether}(epoch);
        vm.prank(bob);
        game.betBull{value: 3 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE - 1);

        assertEq(game.treasuryAmount(), 5 ether);
        vm.prank(alice);
        vm.expectRevert(PricePrediction.NotWinner.selector);
        game.claim(epoch);

        vm.prank(alice);
        vm.expectRevert(PricePrediction.NotOwner.selector);
        game.claimTreasury();

        uint256 before = address(this).balance;
        game.claimTreasury();
        assertEq(address(this).balance, before + 5 ether);
        assertEq(game.treasuryAmount(), 0);
        assertEq(address(game).balance, 0);
    }

    function testHiddenOneSidedWinnersGetStakeBackMinusFee() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 10 ether}(epoch);
        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE + 100);

        vm.prank(alice);
        game.claim(epoch);
        assertEq(alice.balance, 99.7 ether);
        assertEq(game.treasuryAmount(), 0.3 ether);
    }

    function testHiddenLockBoundaryForBets() public {
        uint256 start = block.timestamp;
        uint256 epoch = _start(LOCK_PRICE);
        (uint256 startTs, uint256 lockTs, , , , , , , ) = game.rounds(epoch);
        assertEq(startTs, start);
        assertEq(lockTs, start + INTERVAL);

        vm.warp(lockTs - 1);
        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);

        vm.warp(lockTs);
        vm.prank(bob);
        vm.expectRevert(PricePrediction.RoundLocked.selector);
        game.betBear{value: 1 ether}(epoch);
        assertEq(bob.balance, 100 ether);
    }

    function testHiddenMinBetBoundaryAndZeroBet() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBear{value: MIN_BET}(epoch);
        (, uint256 amount, ) = game.ledger(epoch, alice);
        assertEq(amount, MIN_BET);

        PricePrediction free = new PricePrediction(operator, INTERVAL, 0, 0);
        vm.prank(operator);
        free.startRound(1);
        vm.prank(bob);
        vm.expectRevert(PricePrediction.BetTooSmall.selector);
        free.betBull{value: 0}(1);
    }

    function testHiddenCloseWindow() public {
        uint256 e1 = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 1 ether}(e1);
        (, uint256 lockTs, , , , , , , ) = game.rounds(e1);

        vm.prank(operator);
        vm.expectRevert(PricePrediction.RoundNotStarted.selector);
        game.closeRound(99, LOCK_PRICE);

        vm.warp(lockTs - 1);
        vm.prank(operator);
        vm.expectRevert(PricePrediction.TooEarly.selector);
        game.closeRound(e1, LOCK_PRICE + 1);

        // Exactly at the end of the buffer is still allowed.
        vm.warp(lockTs + BUFFER);
        _close(e1, LOCK_PRICE + 1);

        vm.prank(operator);
        vm.expectRevert(PricePrediction.RoundAlreadyClosed.selector);
        game.closeRound(e1, LOCK_PRICE - 1);

        (, , , int256 closePrice, , , , , ) = game.rounds(e1);
        assertEq(closePrice, LOCK_PRICE + 1);
    }

    function testHiddenAbandonedRoundRefundsAfterBuffer() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 2 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 5 ether}(epoch);
        (, uint256 lockTs, , , , , , , ) = game.rounds(epoch);

        vm.warp(lockTs + BUFFER);
        vm.prank(alice);
        vm.expectRevert(PricePrediction.NotClaimable.selector);
        game.claim(epoch);

        vm.warp(lockTs + BUFFER + 1);
        vm.prank(operator);
        vm.expectRevert(PricePrediction.BufferPassed.selector);
        game.closeRound(epoch, LOCK_PRICE + 1);

        vm.prank(alice);
        game.claim(epoch);
        vm.prank(bob);
        game.claim(epoch);
        assertEq(alice.balance, 100 ether);
        assertEq(bob.balance, 100 ether);
        assertEq(game.treasuryAmount(), 0);
        assertEq(address(game).balance, 0);

        vm.prank(alice);
        vm.expectRevert(PricePrediction.AlreadyClaimed.selector);
        game.claim(epoch);
    }

    function testHiddenClaimGuards() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 1 ether}(epoch);

        // Open round, before the lock.
        vm.prank(alice);
        vm.expectRevert(PricePrediction.NotClaimable.selector);
        game.claim(epoch);

        vm.prank(dave);
        vm.expectRevert(PricePrediction.NoBet.selector);
        game.claim(epoch);

        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE + 1);

        vm.prank(dave);
        vm.expectRevert(PricePrediction.NoBet.selector);
        game.claim(epoch);

        vm.prank(dave);
        vm.expectRevert(PricePrediction.NoBet.selector);
        game.claim(42);
    }

    function testHiddenRoundsAreIndependent() public {
        uint256 e1 = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 1 ether}(e1);
        vm.prank(bob);
        game.betBear{value: 1 ether}(e1);

        uint256 e2 = _start(LOCK_PRICE + 10);
        assertEq(e2, 2);
        vm.prank(alice);
        game.betBear{value: 2 ether}(e2);
        vm.prank(bob);
        game.betBull{value: 2 ether}(e2);

        vm.warp(block.timestamp + INTERVAL);
        _close(e1, LOCK_PRICE + 1); // bull wins round 1
        _close(e2, LOCK_PRICE + 9); // bear wins round 2

        vm.prank(alice);
        game.claim(e1);
        vm.prank(alice);
        game.claim(e2);
        // 1.94 from round 1 and 3.88 from round 2 on 3 BNB staked.
        assertEq(alice.balance, 97 ether + 1.94 ether + 3.88 ether);

        vm.prank(bob);
        vm.expectRevert(PricePrediction.NotWinner.selector);
        game.claim(e1);
        vm.prank(bob);
        vm.expectRevert(PricePrediction.NotWinner.selector);
        game.claim(e2);

        assertEq(game.treasuryAmount(), 0.18 ether);
        assertEq(address(game).balance, 0.18 ether);
    }

    function testHiddenRoundingNeverOverpays() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 1 ether + 1}(epoch);
        vm.prank(bob);
        game.betBull{value: 2 ether + 3}(epoch);
        vm.prank(carol);
        game.betBull{value: 0.333333333333333333 ether}(epoch);
        vm.prank(dave);
        game.betBear{value: 7.777777777777777777 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE + 1);

        (, , , , uint256 bull, uint256 bear, uint256 base, uint256 reward, ) = game.rounds(epoch);
        uint256 total = bull + bear;
        uint256 fee = (total * 300) / 10_000;
        assertEq(base, bull);
        assertEq(reward, total - fee);
        assertEq(game.treasuryAmount(), fee);

        uint256 aliceBefore = alice.balance;
        vm.prank(alice);
        game.claim(epoch);
        assertEq(alice.balance - aliceBefore, ((1 ether + 1) * reward) / base);
        vm.prank(bob);
        game.claim(epoch);
        vm.prank(carol);
        game.claim(epoch);

        // Whatever dust is left, the treasury share is still fully backed.
        assertGe(address(game).balance, game.treasuryAmount());
        assertLt(address(game).balance - game.treasuryAmount(), 3);
        game.claimTreasury();
    }

    function testHiddenReentrantClaimIsPaidOnce() public {
        ReentrantClaimer attacker = new ReentrantClaimer(game);
        uint256 epoch = _start(LOCK_PRICE);
        attacker.bet{value: 1 ether}(epoch);
        vm.prank(alice);
        game.betBull{value: 1 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 2 ether}(epoch);

        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE + 1);

        attacker.claim();
        assertEq(attacker.reentryAttempts(), 1);
        assertFalse(attacker.reentrySucceeded());
        assertEq(address(attacker).balance, 1.94 ether);

        vm.prank(alice);
        game.claim(epoch);
        assertEq(alice.balance, 99 ether + 1.94 ether);
        assertEq(address(game).balance, game.treasuryAmount());
    }

    function testHiddenTreasuryClaimIsOwnerOnlyAndResets() public {
        uint256 epoch = _start(LOCK_PRICE);
        vm.prank(alice);
        game.betBull{value: 5 ether}(epoch);
        vm.prank(bob);
        game.betBear{value: 5 ether}(epoch);
        vm.warp(block.timestamp + INTERVAL);
        _close(epoch, LOCK_PRICE - 7);

        vm.prank(operator);
        vm.expectRevert(PricePrediction.NotOwner.selector);
        game.claimTreasury();

        uint256 before = address(this).balance;
        game.claimTreasury();
        assertEq(address(this).balance - before, 0.3 ether);
        game.claimTreasury();
        assertEq(address(this).balance - before, 0.3 ether);

        // Bob's winnings are untouched by the treasury withdrawal.
        vm.prank(bob);
        game.claim(epoch);
        assertEq(bob.balance, 95 ether + 9.7 ether);
    }
}
