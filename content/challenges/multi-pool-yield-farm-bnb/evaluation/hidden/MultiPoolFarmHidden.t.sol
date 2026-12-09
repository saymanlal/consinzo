// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/MultiPoolFarm.sol";

contract HiddenFarmToken {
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

contract MultiPoolFarmHiddenTest is Test {
    MultiPoolFarm internal farm;
    HiddenFarmToken internal reward;
    HiddenFarmToken internal lpA;
    HiddenFarmToken internal lpB;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA401);
    uint256 internal start;

    function setUp() public {
        reward = new HiddenFarmToken();
        lpA = new HiddenFarmToken();
        lpB = new HiddenFarmToken();
        farm = new MultiPoolFarm(address(reward), 10 ether);
        reward.mint(address(farm), 1_000_000 ether);

        _fund(alice);
        _fund(bob);
        _fund(carol);

        start = block.number + 50;
        vm.roll(start);
    }

    function _fund(address who) internal {
        lpA.mint(who, 1_000 ether);
        lpB.mint(who, 1_000 ether);
        vm.startPrank(who);
        lpA.approve(address(farm), type(uint256).max);
        lpB.approve(address(farm), type(uint256).max);
        vm.stopPrank();
    }

    function testHiddenPoolsSplitByAllocPoint() public {
        farm.addPool(100, address(lpA));
        farm.addPool(300, address(lpB));
        assertEq(farm.totalAllocPoint(), 400);

        vm.prank(alice);
        farm.deposit(0, 10 ether);
        vm.prank(bob);
        farm.deposit(1, 500 ether);

        vm.roll(start + 8);
        // 80 reward tokens: 25% to pool 0, 75% to pool 1. Stake size across pools is irrelevant.
        assertEq(farm.pendingReward(0, alice), 20 ether);
        assertEq(farm.pendingReward(1, bob), 60 ether);
        assertEq(farm.pendingReward(1, alice), 0);
    }

    function testHiddenSetAllocPointSettlesPastBlocksFirst() public {
        farm.addPool(100, address(lpA));
        farm.addPool(100, address(lpB));
        vm.prank(alice);
        farm.deposit(0, 100 ether);
        vm.prank(bob);
        farm.deposit(1, 100 ether);

        vm.roll(start + 10);
        farm.setAllocPoint(1, 300);
        assertEq(farm.totalAllocPoint(), 400);
        assertEq(farm.getPool(1).allocPoint, 300);

        vm.roll(start + 20);
        // First 10 blocks 50/50, next 10 blocks 25/75.
        assertEq(farm.pendingReward(0, alice), 75 ether);
        assertEq(farm.pendingReward(1, bob), 125 ether);

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.NotOwner.selector);
        farm.setAllocPoint(0, 1);

        vm.expectRevert(MultiPoolFarm.InvalidPool.selector);
        farm.setAllocPoint(2, 1);
    }

    function testHiddenNewPoolDoesNotDilutePastRewards() public {
        farm.addPool(100, address(lpA));
        vm.prank(alice);
        farm.deposit(0, 100 ether);

        vm.roll(start + 10);
        farm.addPool(100, address(lpB));
        assertEq(farm.getPool(1).lastRewardBlock, start + 10);

        vm.roll(start + 20);
        assertEq(farm.pendingReward(0, alice), 150 ether);

        // Nobody staked in pool 1 for 10 blocks; a late joiner earns only from now on.
        vm.prank(bob);
        farm.deposit(1, 1 ether);
        assertEq(farm.pendingReward(1, bob), 0);
        vm.roll(start + 22);
        assertEq(farm.pendingReward(1, bob), 10 ether);
    }

    function testHiddenLateJoinerGetsNoPastRewardsAndTopUpPaysPending() public {
        farm.addPool(100, address(lpA));
        vm.prank(alice);
        farm.deposit(0, 100 ether);

        vm.roll(start + 10);
        vm.prank(bob);
        farm.deposit(0, 100 ether);
        assertEq(farm.pendingReward(0, bob), 0);

        vm.roll(start + 20);
        // Alice tops up: her 150 pending is paid out, not lost and not doubled.
        vm.prank(alice);
        farm.deposit(0, 200 ether);
        assertEq(reward.balanceOf(alice), 150 ether);
        assertEq(farm.pendingReward(0, alice), 0);
        assertEq(farm.getUser(0, alice).amount, 300 ether);

        vm.roll(start + 24);
        // 40 tokens: Alice 300/400, Bob 100/400.
        assertEq(farm.pendingReward(0, alice), 30 ether);
        assertEq(farm.pendingReward(0, bob), 60 ether);

        vm.prank(bob);
        farm.withdraw(0, 100 ether);
        assertEq(reward.balanceOf(bob), 60 ether);
        assertEq(lpA.balanceOf(bob), 1_000 ether);

        // Everything paid plus everything pending equals everything emitted.
        assertEq(reward.balanceOf(alice) + reward.balanceOf(bob) + farm.pendingReward(0, alice), 240 ether);
    }

    function testHiddenHarvestTwiceInSameBlockPaysOnce() public {
        farm.addPool(100, address(lpA));
        vm.prank(alice);
        farm.deposit(0, 40 ether);
        vm.roll(start + 3);

        vm.prank(alice);
        assertEq(farm.harvest(0), 30 ether);
        vm.prank(alice);
        assertEq(farm.harvest(0), 0);
        assertEq(reward.balanceOf(alice), 30 ether);

        // A user with no stake harvests nothing.
        vm.prank(carol);
        assertEq(farm.harvest(0), 0);
        assertEq(reward.balanceOf(carol), 0);
    }

    function testHiddenEmergencyWithdrawForfeitsRewards() public {
        farm.addPool(100, address(lpA));
        vm.prank(alice);
        farm.deposit(0, 100 ether);
        vm.prank(bob);
        farm.deposit(0, 100 ether);

        vm.roll(start + 10);
        vm.prank(alice);
        farm.emergencyWithdraw(0);
        assertEq(lpA.balanceOf(alice), 1_000 ether);
        assertEq(reward.balanceOf(alice), 0);
        assertEq(farm.pendingReward(0, alice), 0);
        assertEq(farm.getUser(0, alice).amount, 0);
        assertEq(farm.getPool(0).totalStaked, 100 ether);

        vm.roll(start + 20);
        // Bob: half of the first 100, all of the next 100.
        assertEq(farm.pendingReward(0, bob), 150 ether);
        assertEq(farm.pendingReward(0, alice), 0);

        // Coming back after an emergency exit starts from zero.
        vm.prank(alice);
        farm.deposit(0, 100 ether);
        assertEq(reward.balanceOf(alice), 0);
        vm.roll(start + 22);
        assertEq(farm.pendingReward(0, alice), 10 ether);
    }

    function testHiddenEmergencyWithdrawWorksWithoutRewardFunds() public {
        HiddenFarmToken emptyReward = new HiddenFarmToken();
        MultiPoolFarm broke = new MultiPoolFarm(address(emptyReward), 10 ether);
        broke.addPool(100, address(lpA));
        vm.prank(alice);
        lpA.approve(address(broke), type(uint256).max);
        vm.prank(alice);
        broke.deposit(0, 100 ether);

        vm.roll(start + 5);
        // The farm holds no reward tokens, so a normal withdraw cannot pay.
        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.TransferFailed.selector);
        broke.withdraw(0, 100 ether);

        vm.prank(alice);
        broke.emergencyWithdraw(0);
        assertEq(lpA.balanceOf(alice), 1_000 ether);
    }

    function testHiddenRejectsBadInputs() public {
        vm.expectRevert(MultiPoolFarm.ZeroAddress.selector);
        farm.addPool(100, address(0));

        farm.addPool(100, address(lpA));

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.ZeroAmount.selector);
        farm.deposit(0, 0);

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.ZeroAmount.selector);
        farm.withdraw(0, 0);

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.InvalidPool.selector);
        farm.deposit(1, 1 ether);

        vm.expectRevert(MultiPoolFarm.InvalidPool.selector);
        farm.pendingReward(1, alice);

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.InvalidPool.selector);
        farm.emergencyWithdraw(1);

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.InsufficientStake.selector);
        farm.withdraw(0, 1);
    }

    function testHiddenZeroAllocPoolEarnsNothing() public {
        farm.addPool(0, address(lpA));
        farm.addPool(100, address(lpB));
        vm.prank(alice);
        farm.deposit(0, 100 ether);
        vm.prank(bob);
        farm.deposit(1, 100 ether);

        vm.roll(start + 10);
        assertEq(farm.pendingReward(0, alice), 0);
        assertEq(farm.pendingReward(1, bob), 100 ether);

        farm.setAllocPoint(0, 100);
        vm.roll(start + 20);
        assertEq(farm.pendingReward(0, alice), 50 ether);
        assertEq(farm.pendingReward(1, bob), 150 ether);
    }
}
