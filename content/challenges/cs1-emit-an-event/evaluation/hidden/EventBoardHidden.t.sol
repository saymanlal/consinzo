// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EventBoard.sol";

contract EventBoardHiddenTest is Test {
    function testHiddenRejectsEmptyAndCountsSequentially() public {
        EventBoard eb = new EventBoard();
        vm.expectRevert();
        eb.postNote("");
        eb.postNote("First");
        eb.postNote("Second");
        assertEq(eb.totalPosts(), 2);
    }
}
