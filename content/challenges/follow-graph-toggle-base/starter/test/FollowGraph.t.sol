// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/FollowGraph.sol";

contract FollowGraphTest is Test {
    FollowGraph internal graph;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    function setUp() public {
        graph = new FollowGraph();
    }

    function testFollowSetsFlag() public {
        assertFalse(graph.isFollowing(alice, carol));
        vm.prank(alice);
        graph.follow(carol);
        assertTrue(graph.isFollowing(alice, carol));
    }

    function testFollowTwiceCountsOnce() public {
        vm.prank(alice);
        graph.follow(carol);
        assertEq(graph.followerCount(carol), 1);
        vm.prank(alice);
        graph.follow(carol);
        assertEq(graph.followerCount(carol), 1);
    }

    function testUnfollowClearsFlagAndCount() public {
        vm.prank(alice);
        graph.follow(carol);
        vm.prank(bob);
        graph.follow(carol);
        assertEq(graph.followerCount(carol), 2);
        vm.prank(alice);
        graph.unfollow(carol);
        assertFalse(graph.isFollowing(alice, carol));
        assertEq(graph.followerCount(carol), 1);
    }

    function testUnfollowWhenNotFollowingIsNoop() public {
        vm.prank(alice);
        graph.follow(carol);
        vm.prank(bob);
        graph.unfollow(carol);
        assertEq(graph.followerCount(carol), 1);
        assertTrue(graph.isFollowing(alice, carol));
    }

    function testFollowsAreIndependentPerUser() public {
        vm.prank(alice);
        graph.follow(carol);
        assertFalse(graph.isFollowing(bob, carol));
        assertFalse(graph.isFollowing(carol, alice));
        assertFalse(graph.isFollowing(alice, bob));
        assertEq(graph.followerCount(alice), 0);
    }
}
