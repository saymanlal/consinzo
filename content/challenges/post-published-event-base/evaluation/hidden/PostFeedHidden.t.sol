// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/PostFeed.sol";

contract PostFeedHiddenTest is Test {
    function testHiddenIdZeroIsNeverUsed() public {
        PostFeed feed = new PostFeed();
        vm.prank(address(0xA11CE));
        feed.publish("gm");
        assertEq(feed.authorOf(0), address(0));
        assertEq(feed.authorOf(1), address(0xA11CE));
        assertEq(feed.authorOf(2), address(0));
    }

    function testHiddenManyPostsStaySequential() public {
        PostFeed feed = new PostFeed();
        for (uint160 i = 1; i <= 5; i++) {
            vm.prank(address(i));
            uint256 id = feed.publish("post");
            assertEq(id, uint256(i));
            assertEq(feed.authorOf(id), address(i));
        }
        assertEq(feed.postCount(), 5);
    }

    function testHiddenEmptyAndLongTextAccepted() public {
        PostFeed feed = new PostFeed();
        uint256 a = feed.publish("");
        uint256 b = feed.publish("Shipping a tipping app on Base this weekend. Low fees make micro-tips practical!");
        assertEq(a, 1);
        assertEq(b, 2);
        assertEq(feed.authorOf(b), address(this));
    }
}
