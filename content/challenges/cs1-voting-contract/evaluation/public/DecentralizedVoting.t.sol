// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/DecentralizedVoting.sol";

contract DecentralizedVotingTest is Test {
    function testElectionFlow() public {
        DecentralizedVoting dv = new DecentralizedVoting();
        dv.addCandidate("Alice");
        dv.addCandidate("Bob");
        vm.prank(address(0x1));
        dv.vote(1);
        vm.prank(address(0x2));
        dv.vote(1);
        vm.prank(address(0x3));
        dv.vote(0);
        assertEq(dv.winningCandidateName(), "Bob");
    }
}
