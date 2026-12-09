// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PlayToEarnRewards.sol";

/// Minimal BEP-20 standing in for the game's reward token.
contract MockGameToken {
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

contract PlayToEarnRewardsTest is Test {
    PlayToEarnRewards internal game;
    MockGameToken internal token;
    address internal server = address(0x5E4F);
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    uint256 internal constant RATE = 2 ether; // 2 tokens per point
    uint256 internal constant CAP = 100; // points per player per day
    uint256 internal constant DAY0 = 1_000 days;

    function setUp() public {
        vm.warp(DAY0);
        token = new MockGameToken();
        game = new PlayToEarnRewards(address(token), RATE, CAP);
        token.mint(address(game), 100_000 ether);
        game.setReporter(server, true);
    }

    function _report(address player, uint256 matchNo, uint256 points) internal {
        vm.prank(server);
        game.reportScore(player, bytes32(matchNo), points);
    }

    function testReportedPointsCanBeClaimedAsTokens() public {
        _report(alice, 1, 30);
        assertEq(game.pendingPoints(alice), 30);
        assertEq(game.claimablePoints(alice), 30);

        vm.prank(alice);
        uint256 reward = game.claim();
        assertEq(reward, 60 ether);
        assertEq(token.balanceOf(alice), 60 ether);
        assertEq(game.pendingPoints(alice), 0);
        assertEq(game.totalRewardsPaid(), 60 ether);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.NothingToClaim.selector);
        game.claim();
    }

    function testOnlyReporterCanReportScores() public {
        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.NotReporter.selector);
        game.reportScore(alice, bytes32(uint256(1)), 1_000);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.NotOwner.selector);
        game.setReporter(alice, true);

        assertTrue(game.isReporter(server));
        assertFalse(game.isReporter(alice));
        assertEq(game.pendingPoints(alice), 0);
    }

    function testSameMatchCannotBeReportedTwice() public {
        _report(alice, 7, 10);

        vm.prank(server);
        vm.expectRevert(PlayToEarnRewards.MatchAlreadyReported.selector);
        game.reportScore(alice, bytes32(uint256(7)), 10);

        // The same match can still be reported for another player.
        _report(bob, 7, 5);
        assertEq(game.pendingPoints(alice), 10);
        assertEq(game.pendingPoints(bob), 5);
    }

    function testDailyCapLimitsClaimAndRestWaitsForNextDay() public {
        _report(alice, 1, 250);
        assertEq(game.claimablePoints(alice), 100);

        vm.prank(alice);
        assertEq(game.claim(), 200 ether);
        assertEq(game.pendingPoints(alice), 150);

        vm.prank(alice);
        vm.expectRevert(PlayToEarnRewards.DailyCapReached.selector);
        game.claim();

        vm.warp(DAY0 + 1 days);
        vm.prank(alice);
        assertEq(game.claim(), 200 ether);
        assertEq(game.pendingPoints(alice), 50);
        assertEq(token.balanceOf(alice), 400 ether);
    }
}
