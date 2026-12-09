// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/StakeVote.sol";

contract HiddenVoteToken {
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

contract StakeVoteHiddenTest is Test {
    HiddenVoteToken internal token;
    StakeVote internal gov;

    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal mallory = address(0xBAD);

    uint256 internal constant PERIOD = 2 days;

    function setUp() public {
        token = new HiddenVoteToken();
        gov = new StakeVote(address(token), 50 ether, 300 ether, PERIOD);
        address[3] memory users = [alice, bob, mallory];
        for (uint256 i = 0; i < users.length; i++) {
            token.mint(users[i], 1_000 ether);
            vm.prank(users[i]);
            token.approve(address(gov), type(uint256).max);
        }
    }

    function testHiddenVoteMoveVoteReuseIsBlocked() public {
        vm.prank(mallory);
        gov.lockTokens(200 ether);
        vm.prank(mallory);
        uint256 id = gov.propose("Drain treasury");
        vm.prank(mallory);
        gov.vote(id, true);

        // Mallory tries to pull her tokens out to vote again from a second wallet.
        vm.prank(mallory);
        vm.expectRevert();
        gov.unlockTokens(1 ether);
        assertEq(gov.lockedBalance(mallory), 200 ether);

        // A later proposal she votes on extends the lock to its own end.
        vm.warp(block.timestamp + 1 days);
        vm.prank(mallory);
        uint256 second = gov.propose("Second proposal");
        vm.prank(mallory);
        gov.vote(second, true);

        vm.warp(block.timestamp + 1 days); // first proposal over, second still active
        vm.prank(mallory);
        vm.expectRevert();
        gov.unlockTokens(1 ether);

        vm.warp(block.timestamp + 1 days); // second proposal over too
        vm.prank(mallory);
        gov.unlockTokens(200 ether);
        assertEq(token.balanceOf(mallory), 1_000 ether);

        // Locking more after voting does not change the weight already counted.
        vm.prank(alice);
        gov.lockTokens(100 ether);
        vm.prank(alice);
        uint256 third = gov.propose("Third proposal");
        vm.prank(alice);
        gov.vote(third, true);
        vm.prank(alice);
        gov.lockTokens(500 ether);
        (uint256 forVotes, ) = gov.getVotes(third);
        assertEq(forVotes, 100 ether);
    }

    function testHiddenStateBoundaries() public {
        vm.prank(alice);
        gov.lockTokens(200 ether);
        vm.prank(bob);
        gov.lockTokens(100 ether);

        vm.prank(alice);
        uint256 exactQuorum = gov.propose("Turnout equals quorum");
        vm.prank(alice);
        uint256 tie = gov.propose("Tied vote");
        vm.prank(alice);
        uint256 noVotes = gov.propose("Nobody votes");

        vm.prank(alice);
        gov.vote(exactQuorum, true);
        vm.prank(bob);
        gov.vote(exactQuorum, false);

        vm.prank(mallory);
        gov.lockTokens(100 ether);

        // 200 for vs 100 + 100 against: a tie with turnout above quorum.
        vm.prank(alice);
        gov.vote(tie, true);
        vm.prank(bob);
        gov.vote(tie, false);
        vm.prank(mallory);
        gov.vote(tie, false);

        vm.warp(block.timestamp + PERIOD - 1);
        assertEq(uint256(gov.state(exactQuorum)), uint256(StakeVote.ProposalState.Active));

        vm.warp(block.timestamp + 1);
        assertEq(uint256(gov.state(exactQuorum)), uint256(StakeVote.ProposalState.Succeeded));
        // A tie is not a majority, so it is Defeated even with enough turnout.
        assertEq(uint256(gov.state(tie)), uint256(StakeVote.ProposalState.Defeated));
        assertEq(uint256(gov.state(noVotes)), uint256(StakeVote.ProposalState.Defeated));

        vm.expectRevert();
        gov.state(99);
    }

    function testHiddenInvalidActionsRevert() public {
        vm.prank(alice);
        gov.lockTokens(100 ether);
        vm.prank(alice);
        uint256 id = gov.propose("Something");

        // No locked tokens means no voting power.
        vm.prank(bob);
        vm.expectRevert();
        gov.vote(id, true);

        // Unknown proposal.
        vm.prank(alice);
        vm.expectRevert();
        gov.vote(id + 1, true);

        // Cannot unlock more than locked.
        vm.prank(alice);
        vm.expectRevert();
        gov.unlockTokens(101 ether);

        // Zero lock is rejected.
        vm.prank(bob);
        vm.expectRevert();
        gov.lockTokens(0);

        // Unlocking without having voted is always allowed.
        vm.prank(alice);
        gov.unlockTokens(40 ether);
        assertEq(gov.lockedBalance(alice), 60 ether);
    }
}
