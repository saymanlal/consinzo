// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DecentralizedVoting.sol";

contract DecentralizedVotingHiddenTest is Test {
    function testHiddenDoubleVoteAndClosedRevert() public {
        DecentralizedVoting dv = new DecentralizedVoting();
        dv.addCandidate("Alice");
        vm.prank(address(0xA));
        dv.vote(0);
        vm.prank(address(0xA));
        vm.expectRevert();
        dv.vote(0);
        dv.setVotingOpen(false);
        vm.prank(address(0xB));
        vm.expectRevert();
        dv.vote(0);
    }
}
