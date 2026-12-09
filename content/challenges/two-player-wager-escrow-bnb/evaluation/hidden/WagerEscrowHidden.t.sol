// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/WagerEscrow.sol";

contract WagerEscrowHiddenTest is Test {
    WagerEscrow internal escrow;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal referee = address(0x5EF);

    function setUp() public {
        escrow = new WagerEscrow();
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function _createAndJoin(uint256 stake) internal returns (uint256 id) {
        vm.prank(alice);
        id = escrow.createMatch{value: stake}(bob, referee);
        vm.prank(bob);
        escrow.joinMatch{value: stake}(id);
    }

    function testHiddenSettledMatchCannotBeSettledCancelledOrRefunded() public {
        uint256 id = _createAndJoin(2 ether);
        vm.prank(referee);
        escrow.declareWinner(id, alice);
        assertEq(alice.balance, 12 ether);

        vm.prank(referee);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.declareWinner(id, alice);

        vm.prank(alice);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.cancelMatch(id);

        vm.warp(block.timestamp + 2 days);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.claimTimeout(id);

        assertEq(address(escrow).balance, 0);
    }

    function testHiddenCancelledMatchIsClosedForGood() public {
        vm.prank(alice);
        uint256 id = escrow.createMatch{value: 1 ether}(bob, referee);
        vm.prank(alice);
        escrow.cancelMatch(id);

        vm.prank(alice);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.cancelMatch(id);

        vm.prank(bob);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.joinMatch{value: 1 ether}(id);

        assertEq(alice.balance, 10 ether);
        assertEq(address(escrow).balance, 0);
    }

    function testHiddenTimeoutBoundaryAndSingleRefund() public {
        // Two matches so the escrow holds more than one match's stakes.
        uint256 first = _createAndJoin(1 ether);
        uint256 joinedAt = block.timestamp;
        _createAndJoin(3 ether);

        vm.warp(joinedAt + escrow.TIMEOUT() - 1);
        vm.expectRevert(WagerEscrow.TooEarly.selector);
        escrow.claimTimeout(first);

        vm.warp(joinedAt + escrow.TIMEOUT());
        escrow.claimTimeout(first);
        assertEq(address(escrow).balance, 6 ether);

        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.claimTimeout(first);

        vm.prank(referee);
        vm.expectRevert(WagerEscrow.WrongStatus.selector);
        escrow.declareWinner(first, bob);

        assertEq(address(escrow).balance, 6 ether);
        assertEq(alice.balance, 10 ether - 3 ether);
        assertEq(bob.balance, 10 ether - 3 ether);
    }
}
