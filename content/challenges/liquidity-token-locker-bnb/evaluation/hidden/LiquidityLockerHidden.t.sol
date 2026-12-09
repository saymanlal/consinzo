// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/LiquidityLocker.sol";

/// BEP-20 that burns 2% of every transfer, like many "tax" tokens on BNB Chain.
contract HiddenFeeToken {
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
        _move(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        allowance[from][msg.sender] -= amount;
        _move(from, to, amount);
        return true;
    }

    function _move(address from, address to, uint256 amount) internal {
        uint256 fee = (amount * 2) / 100;
        balanceOf[from] -= amount;
        balanceOf[to] += amount - fee;
    }
}

/// Plain BEP-20 with no return value on transfers (older token style).
contract HiddenPlainToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external {
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
    }

    function transferFrom(address from, address to, uint256 amount) external {
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
    }
}

contract LiquidityLockerHiddenTest is Test {
    LiquidityLocker internal locker;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        locker = new LiquidityLocker();
    }

    function testHiddenRecordsAmountActuallyReceived() public {
        HiddenFeeToken fee = new HiddenFeeToken();
        fee.mint(alice, 1_000 ether);
        vm.prank(alice);
        fee.approve(address(locker), type(uint256).max);

        uint256 unlockTime = block.timestamp + 3 days;
        vm.prank(alice);
        uint256 id = locker.lock(address(fee), 1_000 ether, unlockTime);
        assertEq(locker.getLock(id).amount, 980 ether);
        assertEq(fee.balanceOf(address(locker)), 980 ether);

        vm.warp(unlockTime);
        vm.prank(alice);
        locker.withdraw(id);
        assertEq(fee.balanceOf(address(locker)), 0);
        assertEq(fee.balanceOf(alice), 960.4 ether);
    }

    function testHiddenLocksAreIsolatedAndWithdrawOnce() public {
        HiddenPlainToken lp = new HiddenPlainToken();
        lp.mint(alice, 500 ether);
        lp.mint(bob, 500 ether);
        vm.prank(alice);
        lp.approve(address(locker), type(uint256).max);
        vm.prank(bob);
        lp.approve(address(locker), type(uint256).max);

        uint256 t0 = block.timestamp;
        vm.prank(alice);
        uint256 aliceLock = locker.lock(address(lp), 200 ether, t0 + 1 days);
        vm.prank(bob);
        uint256 bobLock = locker.lock(address(lp), 300 ether, t0 + 10 days);
        assertTrue(aliceLock != bobLock);

        vm.warp(t0 + 1 days);
        vm.prank(alice);
        locker.withdraw(aliceLock);
        assertEq(lp.balanceOf(alice), 500 ether);
        assertEq(lp.balanceOf(address(locker)), 300 ether);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.AlreadyWithdrawn.selector);
        locker.withdraw(aliceLock);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.AlreadyWithdrawn.selector);
        locker.extendLock(aliceLock, t0 + 100 days);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.NotLockOwner.selector);
        locker.withdraw(bobLock);

        vm.prank(bob);
        vm.expectRevert(LiquidityLocker.StillLocked.selector);
        locker.withdraw(bobLock);

        vm.warp(t0 + 10 days);
        vm.prank(bob);
        locker.withdraw(bobLock);
        assertEq(lp.balanceOf(bob), 500 ether);
        assertEq(lp.balanceOf(address(locker)), 0);
    }

    function testHiddenRejectsBadLockInputs() public {
        HiddenPlainToken lp = new HiddenPlainToken();
        lp.mint(alice, 10 ether);
        vm.prank(alice);
        lp.approve(address(locker), type(uint256).max);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.ZeroAmount.selector);
        locker.lock(address(lp), 0, block.timestamp + 1 days);

        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.UnlockTimeInPast.selector);
        locker.lock(address(lp), 1 ether, block.timestamp);

        vm.prank(alice);
        uint256 id = locker.lock(address(lp), 1 ether, block.timestamp + 1 days);
        vm.prank(alice);
        vm.expectRevert(LiquidityLocker.ZeroAddress.selector);
        locker.transferLockOwnership(id, address(0));
    }
}
