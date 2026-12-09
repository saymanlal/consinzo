// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/WagerEscrow.sol";

contract WagerEscrowTest is Test {
    WagerEscrow internal escrow;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal referee = address(0x5EF);
    address internal stranger = address(0xBAD);

    function setUp() public {
        escrow = new WagerEscrow();
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
        vm.deal(stranger, 10 ether);
    }

    function _create() internal returns (uint256 id) {
        vm.prank(alice);
        id = escrow.createMatch{value: 1 ether}(bob, referee);
    }

    function _createAndJoin() internal returns (uint256 id) {
        id = _create();
        vm.prank(bob);
        escrow.joinMatch{value: 1 ether}(id);
    }

    function testJoinRequiresNamedOpponentAndExactStake() public {
        uint256 id = _create();

        vm.prank(stranger);
        vm.expectRevert(WagerEscrow.NotOpponent.selector);
        escrow.joinMatch{value: 1 ether}(id);

        vm.prank(bob);
        vm.expectRevert(WagerEscrow.WrongStake.selector);
        escrow.joinMatch{value: 0.5 ether}(id);

        vm.prank(bob);
        vm.expectRevert(WagerEscrow.WrongStake.selector);
        escrow.joinMatch{value: 2 ether}(id);

        vm.prank(bob);
        escrow.joinMatch{value: 1 ether}(id);

        WagerEscrow.Match memory m = escrow.getMatch(id);
        assertEq(uint256(m.status), uint256(WagerEscrow.Status.Joined));
        assertEq(m.joinedAt, block.timestamp);
        assertEq(address(escrow).balance, 2 ether);
    }

    function testOnlyRefereeDeclaresAPlayerWhoTakesBothStakes() public {
        uint256 id = _createAndJoin();

        vm.prank(alice);
        vm.expectRevert(WagerEscrow.NotReferee.selector);
        escrow.declareWinner(id, alice);

        vm.prank(referee);
        vm.expectRevert(WagerEscrow.NotPlayer.selector);
        escrow.declareWinner(id, stranger);

        uint256 bobBefore = bob.balance;
        vm.prank(referee);
        escrow.declareWinner(id, bob);

        assertEq(bob.balance, bobBefore + 2 ether);
        assertEq(address(escrow).balance, 0);
        assertEq(uint256(escrow.getMatch(id).status), uint256(WagerEscrow.Status.Settled));
    }

    function testCancelRefundsCreatorBeforeJoin() public {
        uint256 id = _create();
        assertEq(alice.balance, 9 ether);

        vm.prank(bob);
        vm.expectRevert(WagerEscrow.NotCreator.selector);
        escrow.cancelMatch(id);

        vm.prank(alice);
        escrow.cancelMatch(id);
        assertEq(alice.balance, 10 ether);
        assertEq(address(escrow).balance, 0);

        uint256 id2 = _createAndJoin();
        vm.prank(alice);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.cancelMatch(id2);
    }

    function testClaimTimeoutRefundsEachPlayerAfterTimeout() public {
        uint256 id = _createAndJoin();
        uint256 joinedAt = block.timestamp;

        vm.warp(joinedAt + 12 hours);
        vm.expectRevert(WagerEscrow.TooEarly.selector);
        escrow.claimTimeout(id);

        vm.warp(joinedAt + escrow.TIMEOUT() + 1);
        escrow.claimTimeout(id);

        assertEq(alice.balance, 10 ether);
        assertEq(bob.balance, 10 ether);
        assertEq(address(escrow).balance, 0);
        assertEq(uint256(escrow.getMatch(id).status), uint256(WagerEscrow.Status.Refunded));
    }
}
