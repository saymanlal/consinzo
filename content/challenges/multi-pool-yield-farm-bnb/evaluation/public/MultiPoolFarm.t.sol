// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/MultiPoolFarm.sol";

/// Minimal BEP-20 used for both the LP tokens and the reward token.
contract MockFarmToken {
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

contract MultiPoolFarmTest is Test {
    MultiPoolFarm internal farm;
    MockFarmToken internal reward;
    MockFarmToken internal lp;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    uint256 internal constant REWARD_PER_BLOCK = 10 ether;
    uint256 internal start;

    function setUp() public {
        reward = new MockFarmToken();
        lp = new MockFarmToken();
        farm = new MultiPoolFarm(address(reward), REWARD_PER_BLOCK);
        reward.mint(address(farm), 1_000_000 ether);

        lp.mint(alice, 1_000 ether);
        lp.mint(bob, 1_000 ether);
        vm.prank(alice);
        lp.approve(address(farm), type(uint256).max);
        vm.prank(bob);
        lp.approve(address(farm), type(uint256).max);

        start = block.number + 100;
        vm.roll(start);
    }

    function testAddPoolRecordsPoolAndIsOwnerOnly() public {
        uint256 pid = farm.addPool(100, address(lp));
        assertEq(pid, 0);
        assertEq(farm.poolCount(), 1);
        assertEq(farm.totalAllocPoint(), 100);

        MultiPoolFarm.PoolInfo memory p = farm.getPool(0);
        assertEq(p.lpToken, address(lp));
        assertEq(p.allocPoint, 100);
        assertEq(p.lastRewardBlock, start);
        assertEq(p.totalStaked, 0);

        vm.expectRevert(MultiPoolFarm.DuplicatePool.selector);
        farm.addPool(50, address(lp));

        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.NotOwner.selector);
        farm.addPool(50, address(reward));
    }

    function testSingleStakerEarnsEveryBlock() public {
        farm.addPool(100, address(lp));
        vm.prank(alice);
        farm.deposit(0, 100 ether);
        assertEq(lp.balanceOf(address(farm)), 100 ether);
        assertEq(farm.getUser(0, alice).amount, 100 ether);
        assertEq(farm.pendingReward(0, alice), 0);

        vm.roll(start + 10);
        assertEq(farm.pendingReward(0, alice), 100 ether);

        vm.prank(alice);
        uint256 paid = farm.harvest(0);
        assertEq(paid, 100 ether);
        assertEq(reward.balanceOf(alice), 100 ether);
        assertEq(farm.pendingReward(0, alice), 0);
    }

    function testTwoStakersSplitRewardsByStake() public {
        farm.addPool(100, address(lp));
        vm.prank(alice);
        farm.deposit(0, 100 ether);

        vm.roll(start + 10);
        vm.prank(bob);
        farm.deposit(0, 300 ether);

        vm.roll(start + 20);
        // Blocks 0-10: Alice alone (100). Blocks 10-20: Alice 25%, Bob 75% of 100.
        assertEq(farm.pendingReward(0, alice), 125 ether);
        assertEq(farm.pendingReward(0, bob), 75 ether);
    }

    function testWithdrawReturnsStakeAndPaysReward() public {
        farm.addPool(100, address(lp));
        vm.prank(alice);
        farm.deposit(0, 200 ether);

        vm.roll(start + 5);
        vm.prank(alice);
        vm.expectRevert(MultiPoolFarm.InsufficientStake.selector);
        farm.withdraw(0, 200 ether + 1);

        vm.prank(alice);
        farm.withdraw(0, 150 ether);
        assertEq(lp.balanceOf(alice), 950 ether);
        assertEq(reward.balanceOf(alice), 50 ether);
        assertEq(farm.getUser(0, alice).amount, 50 ether);
        assertEq(farm.getPool(0).totalStaked, 50 ether);
    }
}
