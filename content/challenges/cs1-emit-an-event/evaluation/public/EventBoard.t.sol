// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EventBoard.sol";

contract EventBoardTest is Test {
    function testPostNoteUpdatesAndCounts() public {
        EventBoard eb = new EventBoard();
        address alice = address(0xA11CE);
        vm.prank(alice);
        eb.postNote("Hello Web3 logs");
        assertEq(eb.totalPosts(), 1);
        assertEq(eb.latestNote(alice), "Hello Web3 logs");
    }
}
