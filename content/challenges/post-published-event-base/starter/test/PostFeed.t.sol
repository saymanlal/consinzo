// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/PostFeed.sol";

contract PostFeedTest is Test {
    PostFeed internal feed;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        feed = new PostFeed();
    }

    function testIdsStartAtOne() public {
        vm.prank(alice);
        uint256 first = feed.publish("gm Base");
        vm.prank(alice);
        uint256 second = feed.publish("second post");
        assertEq(first, 1);
        assertEq(second, 2);
    }

    function testPostCountMatches() public {
        assertEq(feed.postCount(), 0);
        feed.publish("one");
        feed.publish("two");
        feed.publish("three");
        assertEq(feed.postCount(), 3);
    }

    function testAuthorIsRecorded() public {
        vm.prank(alice);
        uint256 id = feed.publish("hello from alice");
        assertEq(feed.authorOf(id), alice);
    }

    function testDifferentAuthorsGetOwnAddress() public {
        vm.prank(alice);
        uint256 aliceId = feed.publish("gm Base");
        vm.prank(bob);
        uint256 bobId = feed.publish("first post!");
        assertEq(feed.authorOf(aliceId), alice);
        assertEq(feed.authorOf(bobId), bob);
        assertEq(bobId, aliceId + 1);
    }
}
