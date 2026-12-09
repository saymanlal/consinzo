// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SyrupPool.sol";

/// Minimal BEP-20 used only by the tests.
contract MockBEP20 {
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
        require(balanceOf[msg.sender] >= amount, "balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(balanceOf[from] >= amount, "balance");
        require(allowance[from][msg.sender] >= amount, "allowance");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract SyrupPoolTest is Test {
    MockBEP20 internal cake; // staked token
    MockBEP20 internal syrup; // reward token
    SyrupPool internal pool;

    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    uint256 internal constant START = 110;
    uint256 internal constant END = 210;
    uint256 internal constant PER_BLOCK = 10 ether;

    function setUp() public {
        vm.roll(100);
        cake = new MockBEP20();
        syrup = new MockBEP20();
        pool = new SyrupPool(address(cake), address(syrup), PER_BLOCK, START, END);
        // 100 blocks x 10 tokens: the whole reward budget is paid in up front.
        syrup.mint(address(pool), 1_000 ether);

        cake.mint(alice, 1_000 ether);
        cake.mint(bob, 1_000 ether);
        vm.prank(alice);
        cake.approve(address(pool), type(uint256).max);
        vm.prank(bob);
        cake.approve(address(pool), type(uint256).max);
    }

    function testDepositMovesTokensAndRecordsStake() public {
        vm.prank(alice);
        pool.deposit(100 ether);

        (uint256 amount, ) = pool.userInfo(alice);
        assertEq(amount, 100 ether);
        assertEq(pool.totalStaked(), 100 ether);
        assertEq(cake.balanceOf(address(pool)), 100 ether);
        assertEq(cake.balanceOf(alice), 900 ether);
    }

    function testSingleStakerEarnsEveryBlockAndHarvests() public {
        vm.roll(START);
        vm.prank(alice);
        pool.deposit(100 ether);

        vm.roll(START + 5);
        assertEq(pool.pendingReward(alice), 50 ether);

        // deposit(0) is the harvest call.
        vm.prank(alice);
        pool.deposit(0);
        assertEq(syrup.balanceOf(alice), 50 ether);
        assertEq(pool.pendingReward(alice), 0);

        vm.roll(START + 7);
        assertEq(pool.pendingReward(alice), 20 ether);
    }

    function testTwoStakersShareByStake() public {
        vm.roll(START);
        vm.prank(alice);
        pool.deposit(100 ether);

        vm.roll(START + 10);
        vm.prank(bob);
        pool.deposit(300 ether);

        vm.roll(START + 20);
        // Alice: 10 blocks alone (100) + a quarter of the next 10 blocks (25).
        assertEq(pool.pendingReward(alice), 125 ether);
        // Bob joined late: three quarters of 10 blocks, nothing from before.
        assertEq(pool.pendingReward(bob), 75 ether);
    }

    function testRewardsOnlyBetweenStartAndEnd() public {
        vm.prank(alice);
        pool.deposit(100 ether); // block 100, before the start

        vm.roll(START);
        assertEq(pool.pendingReward(alice), 0);

        vm.roll(END + 500);
        assertEq(pool.pendingReward(alice), 1_000 ether);

        vm.prank(alice);
        pool.withdraw(100 ether);
        assertEq(syrup.balanceOf(alice), 1_000 ether);
        assertEq(cake.balanceOf(alice), 1_000 ether);
    }

    function testWithdrawPaysRewardsAndChecksStake() public {
        vm.roll(START);
        vm.prank(alice);
        pool.deposit(100 ether);

        vm.roll(START + 3);
        vm.prank(alice);
        vm.expectRevert(SyrupPool.InsufficientStake.selector);
        pool.withdraw(100 ether + 1);

        vm.prank(alice);
        pool.withdraw(40 ether);
        assertEq(syrup.balanceOf(alice), 30 ether);
        assertEq(cake.balanceOf(alice), 940 ether);
        (uint256 amount, ) = pool.userInfo(alice);
        assertEq(amount, 60 ether);
        assertEq(pool.totalStaked(), 60 ether);
    }

    function testEmergencyWithdrawReturnsStakeWithoutRewards() public {
        vm.roll(START);
        vm.prank(alice);
        pool.deposit(100 ether);

        vm.roll(START + 10);
        vm.prank(alice);
        pool.emergencyWithdraw();

        assertEq(cake.balanceOf(alice), 1_000 ether);
        assertEq(syrup.balanceOf(alice), 0);
        assertEq(pool.totalStaked(), 0);
        assertEq(pool.pendingReward(alice), 0);

        vm.prank(alice);
        vm.expectRevert(SyrupPool.NothingStaked.selector);
        pool.emergencyWithdraw();
    }
}
