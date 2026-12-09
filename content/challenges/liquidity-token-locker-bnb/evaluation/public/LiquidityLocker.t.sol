// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/LiquidityLocker.sol";

/// Minimal BEP-20 standing in for a pool's LP token.
contract MockLpToken {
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

contract LiquidityLockerTest is Test {
    LiquidityLocker internal locker;
    MockLpToken internal lp;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        locker = new LiquidityLocker();
        lp = new MockLpToken();
        lp.mint(alice, 1_000 ether);
        vm.prank(alice);
        lp.approve(address(locker), type(uint256).max);
    }

    function _lock(uint256 amount, uint256 unlockTime) internal returns (uint256 id) {
        vm.prank(alice);
        id = locker.lock(address(lp), amount, unlockTime);
    }

    function testLockPullsTokensAndRecordsDetails() public {
        uint256 unlockTime = block.timestamp + 30 days;
        uint256 id = _lock(400 ether, unlockTime);

        LiquidityLocker.Lock memory l = locker.getLock(id);
        assertEq(l.owner, alice);
        assertEq(l.token, address(lp));
        assertEq(l.amount, 400 ether);
        assertEq(l.unlockTime, unlockTime);
        assertFalse(l.withdrawn);
        assertEq(lp.balanceOf(address(locker)), 400 ether);
        assertEq(lp.balanceOf(alice), 600 ether);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.UnlockTimeInPast.selector);
        locker.lock(address(lp), 100 ether, block.timestamp - 1);
    }

    function testWithdrawOnlyAfterUnlockTime() public {
        uint256 unlockTime = block.timestamp + 7 days;
        uint256 id = _lock(250 ether, unlockTime);

        vm.warp(unlockTime - 1);
        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.StillLocked.selector);
        locker.withdraw(id);

        vm.warp(unlockTime);
        vm.prank(alice);
        locker.withdraw(id);

        assertEq(lp.balanceOf(alice), 1_000 ether);
        assertEq(lp.balanceOf(address(locker)), 0);
        assertTrue(locker.getLock(id).withdrawn);
    }

    function testExtendLockOnlyLaterAndOnlyOwner() public {
        uint256 unlockTime = block.timestamp + 10 days;
        uint256 id = _lock(100 ether, unlockTime);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.InvalidUnlockTime.selector);
        locker.extendLock(id, unlockTime - 1 days);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.InvalidUnlockTime.selector);
        locker.extendLock(id, unlockTime);

        vm.prank(bob);
        vm.expectRevert(LiquidityLocker.NotLockOwner.selector);
        locker.extendLock(id, unlockTime + 30 days);

        vm.prank(alice);
        locker.extendLock(id, unlockTime + 30 days);
        assertEq(locker.getLock(id).unlockTime, unlockTime + 30 days);

        vm.warp(unlockTime + 1 days);
        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.StillLocked.selector);
        locker.withdraw(id);
    }

    function testOnlyNewOwnerWithdrawsAfterTransfer() public {
        uint256 unlockTime = block.timestamp + 1 days;
        uint256 id = _lock(300 ether, unlockTime);

        vm.prank(bob);
        vm.expectRevert(LiquidityLocker.NotLockOwner.selector);
        locker.transferLockOwnership(id, bob);

        vm.prank(alice);
        locker.transferLockOwnership(id, bob);
        assertEq(locker.getLock(id).owner, bob);

        vm.warp(unlockTime);
        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.NotLockOwner.selector);
        locker.withdraw(id);

        vm.prank(bob);
        locker.withdraw(id);
        assertEq(lp.balanceOf(bob), 300 ether);
        assertEq(lp.balanceOf(alice), 700 ether);
    }
}
