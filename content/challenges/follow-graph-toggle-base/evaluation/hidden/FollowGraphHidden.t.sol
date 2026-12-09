// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/FollowGraph.sol";

contract FollowGraphHiddenTest is Test {
    function testHiddenUnfollowOnZeroDoesNotRevert() public {
        FollowGraph graph = new FollowGraph();
        address dave = address(0xDA7E);
        vm.prank(address(0xA11CE));
        graph.unfollow(dave);
        assertEq(graph.followerCount(dave), 0);
        vm.prank(address(0xA11CE));
        graph.follow(dave);
        vm.prank(address(0xA11CE));
        graph.unfollow(dave);
        vm.prank(address(0xA11CE));
        graph.unfollow(dave);
        assertEq(graph.followerCount(dave), 0);
    }

    function testHiddenRefollowCycleStaysAccurate() public {
        FollowGraph graph = new FollowGraph();
        address dave = address(0xDA7E);
        for (uint160 i = 1; i <= 3; i++) {
            vm.prank(address(i));
            graph.follow(dave);
        }
        vm.prank(address(2));
        graph.unfollow(dave);
        vm.prank(address(2));
        graph.follow(dave);
        vm.prank(address(2));
        graph.follow(dave);
        assertEq(graph.followerCount(dave), 3);
        assertTrue(graph.isFollowing(address(2), dave));
    }

    function testHiddenFollowerIsMsgSender() public {
        FollowGraph graph = new FollowGraph();
        address dave = address(0xDA7E);
        graph.follow(dave);
        assertTrue(graph.isFollowing(address(this), dave));
        assertFalse(graph.isFollowing(dave, address(this)));
        assertEq(graph.followerCount(address(this)), 0);
    }
}
