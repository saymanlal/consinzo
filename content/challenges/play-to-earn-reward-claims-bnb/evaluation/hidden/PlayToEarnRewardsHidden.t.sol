// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PlayToEarnRewards.sol";

contract HiddenGameToken {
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

/// Reward token that is also a player: it tries to claim again while a payout is in progress.
contract HiddenReentrantToken {
    mapping(address => uint256) public balanceOf;
    PlayToEarnRewards public game;
    bool public reentered;
    bool public innerClaimSucceeded;

    function setGame(PlayToEarnRewards game_) external {
        game = game_;
    }

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        if (!reentered) {
            reentered = true;
            // msg.sender of this inner call is the token, which was credited points too.
            try game.claim() returns (uint256) {
                innerClaimSucceeded = true;
            } catch {}
        }
        return true;
    }
}

contract PlayToEarnRewardsHiddenTest is Test {
    PlayToEarnRewards internal game;
    HiddenGameToken internal token;
    address internal server = address(0x5E4F);
    address internal server2 = address(0x5E50);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    uint256 internal constant RATE = 3 ether;
    uint256 internal constant CAP = 50;
    uint256 internal constant DAY0 = 2_000 days;

    function setUp() public {
        vm.warp(DAY0 + 5 hours);
        token = new HiddenGameToken();
        game = new PlayToEarnRewards(address(token), RATE, CAP);
        token.mint(address(game), 10_000 ether);
        game.setReporter(server, true);
    }

    function _report(address player, uint256 matchNo, uint256 points) internal {
        vm.prank(server);
        game.reportScore(player, bytes32(matchNo), points);
    }

    function testHiddenSeveralClaimsInOneDayShareOneCap() public {
        _report(alice, 1, 20);
        vm.prank(alice);
        assertEq(game.claim(), 60 ether);

        _report(alice, 2, 20);
        vm.prank(alice);
        assertEq(game.claim(), 60 ether);
        assertEq(game.pointsClaimedOnDay(alice, game.currentDay()), 40);

        // Only 10 points of the cap are left today.
        _report(alice, 3, 20);
        assertEq(game.claimablePoints(alice), 10);
        vm.prank(alice);
        assertEq(game.claim(), 30 ether);
        assertEq(game.pendingPoints(alice), 10);
        assertEq(game.claimablePoints(alice), 0);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.DailyCapReached.selector);
        game.claim();
        assertEq(token.balanceOf(alice), 150 ether);
    }

    function testHiddenCapResetsExactlyAtDayBoundary() public {
        _report(alice, 1, 120);
        vm.prank(alice);
        game.claim();

        // One second before midnight (UTC day boundary): still capped.
        vm.warp(DAY0 + 1 days - 1);
        assertEq(game.claimablePoints(alice), 0);
        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.DailyCapReached.selector);
        game.claim();

        // setUp was 5 hours into the day; the cap follows calendar days, not 24h since last claim.
        vm.warp(DAY0 + 1 days);
        assertEq(game.currentDay(), 2_001);
        assertEq(game.claimablePoints(alice), 50);
        vm.prank(alice);
        assertEq(game.claim(), 150 ether);

        vm.warp(DAY0 + 2 days);
        vm.prank(alice);
        assertEq(game.claim(), 60 ether);
        assertEq(game.pendingPoints(alice), 0);
        assertEq(token.balanceOf(alice), 360 ether);
        assertEq(game.totalRewardsPaid(), 360 ether);
    }

    function testHiddenPlayersHaveSeparateCapsAndBalances() public {
        _report(alice, 1, 80);
        _report(bob, 1, 40);

        vm.prank(alice);
        assertEq(game.claim(), 150 ether);
        // Alice hitting her cap does not touch Bob's.
        assertEq(game.claimablePoints(bob), 40);
        vm.prank(bob);
        assertEq(game.claim(), 120 ether);

        assertEq(game.pendingPoints(alice), 30);
        assertEq(game.pendingPoints(bob), 0);
        assertEq(game.totalRewardsPaid(), 270 ether);
        assertEq(token.balanceOf(address(game)), 10_000 ether - 270 ether);
    }

    function testHiddenBannedPlayerCannotClaimUntilUnbanned() public {
        _report(alice, 1, 10);
        game.setBanned(alice, true);
        assertTrue(game.isBanned(alice));
        assertEq(game.claimablePoints(alice), 0);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.PlayerBanned.selector);
        game.claim();
        assertEq(token.balanceOf(alice), 0);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.NotOwner.selector);
        game.setBanned(alice, false);

        game.setBanned(alice, false);
        vm.prank(alice);
        assertEq(game.claim(), 30 ether);
    }

    function testHiddenReporterCanBeRemovedAndAdded() public {
        game.setReporter(server2, true);
        vm.prank(server2);
        game.reportScore(alice, bytes32(uint256(1)), 5);

        game.setReporter(server, false);
        vm.prank(server);
        vm.expectRevert(PlayToEarnRewards.NotReporter.selector);
        game.reportScore(alice, bytes32(uint256(2)), 5);

        // The owner is not automatically a reporter.
        vm.expectRevert(PlayToEarnRewards.NotReporter.selector);
        game.reportScore(alice, bytes32(uint256(3)), 5);

        // A match reported by one server cannot be replayed through another.
        vm.prank(server2);
        vm.expectRevert(PlayToEarnRewards.MatchAlreadyReported.selector);
        game.reportScore(alice, bytes32(uint256(1)), 5);

        assertEq(game.pendingPoints(alice), 5);
        assertTrue(game.scoreReported(bytes32(uint256(1)), alice));
        assertFalse(game.scoreReported(bytes32(uint256(2)), alice));
    }

    function testHiddenRejectsBadInputs() public {
        vm.expectRevert(PlayToEarnRewards.ZeroAddress.selector);
        game.setReporter(address(0), true);

        vm.prank(server);
        vm.expectRevert(PlayToEarnRewards.ZeroAddress.selector);
        game.reportScore(address(0), bytes32(uint256(1)), 5);

        vm.prank(server);
        vm.expectRevert(PlayToEarnRewards.ZeroPoints.selector);
        game.reportScore(alice, bytes32(uint256(1)), 0);

        // A rejected report does not use up the match id.
        _report(alice, 1, 5);
        assertEq(game.pendingPoints(alice), 5);

        vm.prank(bob);
        vm.expectRevert(PlayToEarnRewards.NothingToClaim.selector);
        game.claim();
    }

    function testHiddenFailedPayoutKeepsPointsClaimable() public {
        HiddenGameToken emptyToken = new HiddenGameToken();
        PlayToEarnRewards broke = new PlayToEarnRewards(address(emptyToken), RATE, CAP);
        broke.setReporter(server, true);
        vm.prank(server);
        broke.reportScore(alice, bytes32(uint256(1)), 10);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.TransferFailed.selector);
        broke.claim();
        assertEq(broke.pendingPoints(alice), 10);
        assertEq(broke.pointsClaimedOnDay(alice, broke.currentDay()), 0);

        emptyToken.mint(address(broke), 30 ether);
        vm.prank(alice);
        assertEq(broke.claim(), 30 ether);
        assertEq(emptyToken.balanceOf(alice), 30 ether);
    }

    function testHiddenReentrantClaimCannotBeatTheCap() public {
        HiddenReentrantToken evil = new HiddenReentrantToken();
        PlayToEarnRewards g = new PlayToEarnRewards(address(evil), 1 ether, 10);
        evil.setGame(g);
        evil.mint(address(g), 1_000 ether);
        g.setReporter(server, true);

        // The token contract itself is a "player" with 25 points and a cap of 10 per day.
        vm.prank(server);
        g.reportScore(address(evil), bytes32(uint256(1)), 25);

        vm.prank(address(evil));
        g.claim();

        assertTrue(evil.reentered());
        assertFalse(evil.innerClaimSucceeded());
        assertEq(evil.balanceOf(address(evil)), 10 ether);
        assertEq(g.pendingPoints(address(evil)), 15);
        assertEq(g.pointsClaimedOnDay(address(evil), g.currentDay()), 10);
        assertEq(g.totalRewardsPaid(), 10 ether);
    }
}
