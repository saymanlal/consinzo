// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/StakeVote.sol";

/// Minimal BEP-20 token used only by the tests.
contract VoteToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract StakeVoteTest is Test {
    VoteToken internal token;
    StakeVote internal gov;

    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    uint256 internal constant THRESHOLD = 100 ether;
    uint256 internal constant QUORUM = 500 ether;
    uint256 internal constant PERIOD = 3 days;

    function setUp() public {
        token = new VoteToken();
        gov = new StakeVote(address(token), THRESHOLD, QUORUM, PERIOD);
        address[3] memory users = [alice, bob, carol];
        for (uint256 i = 0; i < users.length; i++) {
            token.mint(users[i], 1_000 ether);
            vm.prank(users[i]);
            token.approve(address(gov), type(uint256).max);
        }
    }

    function _lock(address user, uint256 amount) internal {
        vm.prank(user);
        gov.lockTokens(amount);
    }

    function _vote(address user, uint256 id, bool support) internal {
        vm.prank(user);
        gov.vote(id, support);
    }

    function testVoteWeightEqualsLockedBalanceAndOneVoteEach() public {
        _lock(alice, 400 ether);
        _lock(bob, 150 ether);
        assertEq(gov.lockedBalance(alice), 400 ether);
        assertEq(token.balanceOf(address(gov)), 550 ether);

        vm.prank(alice);
        uint256 id = gov.propose("List CAKE pair on the launchpad");

        _vote(alice, id, true);
        _vote(bob, id, false);
        (uint256 forVotes, uint256 againstVotes) = gov.getVotes(id);
        assertEq(forVotes, 400 ether);
        assertEq(againstVotes, 150 ether);
        assertTrue(gov.hasVoted(id, alice));

        vm.prank(alice);
        vm.expectRevert();
        gov.vote(id, true);

        vm.prank(bob);
        vm.expectRevert();
        gov.vote(id, true);

        (forVotes, againstVotes) = gov.getVotes(id);
        assertEq(forVotes, 400 ether);
        assertEq(againstVotes, 150 ether);
    }

    function testProposeBelowThresholdReverts() public {
        _lock(bob, 99 ether);
        vm.prank(bob);
        vm.expectRevert();
        gov.propose("Too small to propose");

        _lock(bob, 1 ether);
        vm.prank(bob);
        uint256 id = gov.propose("Exactly at the threshold");
        assertEq(id, 0);
        assertEq(gov.proposalCount(), 1);
    }

    function testVotingAfterPeriodReverts() public {
        _lock(alice, 200 ether);
        _lock(bob, 200 ether);
        vm.prank(alice);
        uint256 id = gov.propose("Reduce swap fee");

        vm.warp(block.timestamp + PERIOD - 1);
        _vote(alice, id, true);

        vm.warp(block.timestamp + 1);
        vm.prank(bob);
        vm.expectRevert();
        gov.vote(id, false);
    }

    function testStateFollowsMajorityAndQuorum() public {
        _lock(alice, 400 ether);
        _lock(bob, 200 ether);
        _lock(carol, 300 ether);

        vm.prank(alice);
        uint256 passing = gov.propose("Passing proposal");
        vm.prank(alice);
        uint256 lowTurnout = gov.propose("Not enough turnout");
        vm.prank(alice);
        uint256 rejected = gov.propose("Majority against");

        _vote(alice, passing, true);
        _vote(bob, passing, false);

        _vote(alice, lowTurnout, true);

        _vote(alice, rejected, true);
        _vote(bob, rejected, false);
        _vote(carol, rejected, false);

        assertEq(uint256(gov.state(passing)), uint256(StakeVote.ProposalState.Active));

        vm.warp(block.timestamp + PERIOD);
        assertEq(uint256(gov.state(passing)), uint256(StakeVote.ProposalState.Succeeded));
        assertEq(uint256(gov.state(lowTurnout)), uint256(StakeVote.ProposalState.Defeated));
        assertEq(uint256(gov.state(rejected)), uint256(StakeVote.ProposalState.Defeated));
    }

    function testUnlockBlockedWhileVoteIsActive() public {
        _lock(alice, 300 ether);
        vm.prank(alice);
        uint256 id = gov.propose("Treasury grant");
        _vote(alice, id, true);

        vm.prank(alice);
        vm.expectRevert();
        gov.unlockTokens(300 ether);

        vm.warp(block.timestamp + PERIOD);
        vm.prank(alice);
        gov.unlockTokens(300 ether);
        assertEq(gov.lockedBalance(alice), 0);
        assertEq(token.balanceOf(alice), 1_000 ether);
    }
}
