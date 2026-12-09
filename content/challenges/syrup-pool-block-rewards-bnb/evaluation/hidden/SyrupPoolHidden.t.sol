// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SyrupPool.sol";

/// Minimal BEP-20 used only by the tests.
contract HiddenMockBEP20 {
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

contract SyrupPoolHiddenTest is Test {
    HiddenMockBEP20 internal cake;
    HiddenMockBEP20 internal syrup;
    SyrupPool internal pool;

    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);

    uint256 internal constant START = 110;
    uint256 internal constant END = 210;
    uint256 internal constant PER_BLOCK = 10 ether;
    uint256 internal constant BUDGET = 1_000 ether;

    function setUp() public {
        vm.roll(100);
        cake = new HiddenMockBEP20();
        syrup = new HiddenMockBEP20();
        pool = new SyrupPool(address(cake), address(syrup), PER_BLOCK, START, END);
        syrup.mint(address(pool), BUDGET);

        address[3] memory users = [alice, bob, carol];
        for (uint256 i = 0; i < 3; i++) {
            cake.mint(users[i], 1_000 ether);
            vm.prank(users[i]);
            cake.approve(address(pool), type(uint256).max);
        }
    }

    function _stake(address who, uint256 amount) internal {
        vm.prank(who);
        pool.deposit(amount);
    }

    function testHiddenInitialState() public {
        assertEq(address(pool.stakedToken()), address(cake));
        assertEq(address(pool.rewardToken()), address(syrup));
        assertEq(pool.rewardPerBlock(), PER_BLOCK);
        assertEq(pool.startBlock(), START);
        assertEq(pool.endBlock(), END);
        assertEq(pool.lastRewardBlock(), START);
        assertEq(pool.accRewardPerShare(), 0);
        assertEq(pool.totalStaked(), 0);
        assertEq(pool.pendingReward(alice), 0);
    }

    function testHiddenLateJoinerGetsNoPastRewards() public {
        vm.roll(START);
        _stake(alice, 100 ether);
        vm.roll(START + 50);
        _stake(bob, 100 ether);

        // Same block: Bob has earned nothing yet, however large the pool history is.
        assertEq(pool.pendingReward(bob), 0);
        vm.prank(bob);
        pool.withdraw(100 ether);
        assertEq(syrup.balanceOf(bob), 0);
        assertEq(cake.balanceOf(bob), 1_000 ether);
        assertEq(pool.pendingReward(alice), 500 ether);
    }

    function testHiddenToppingUpDoesNotRepayOldRewards() public {
        vm.roll(START);
        _stake(alice, 100 ether);
        vm.roll(START + 10);
        _stake(alice, 100 ether); // harvests 100
        assertEq(syrup.balanceOf(alice), 100 ether);
        assertEq(pool.pendingReward(alice), 0);

        // A second action in the same block pays nothing more.
        _stake(alice, 50 ether);
        vm.prank(alice);
        pool.deposit(0);
        assertEq(syrup.balanceOf(alice), 100 ether);

        vm.roll(START + 11);
        assertEq(pool.pendingReward(alice), 10 ether);
        (uint256 amount, ) = pool.userInfo(alice);
        assertEq(amount, 250 ether);
    }

    function testHiddenBlocksWithNoStakersAreNotPaidLater() public {
        // Nobody stakes for the first 30 reward blocks.
        vm.roll(START + 30);
        _stake(alice, 100 ether);
        assertEq(pool.pendingReward(alice), 0);

        vm.roll(START + 40);
        assertEq(pool.pendingReward(alice), 100 ether);

        // Everyone leaves for 20 blocks, then Bob arrives.
        vm.prank(alice);
        pool.withdraw(100 ether);
        vm.roll(START + 60);
        _stake(bob, 10 ether);
        vm.roll(START + 61);
        assertEq(pool.pendingReward(bob), 10 ether);
        assertEq(pool.pendingReward(alice), 0);
        assertEq(syrup.balanceOf(alice), 100 ether);
    }

    function testHiddenStakeAcrossEndBlockStopsAtEnd() public {
        vm.roll(END - 5);
        _stake(alice, 100 ether);
        vm.roll(END + 5);
        assertEq(pool.pendingReward(alice), 50 ether);

        pool.updatePool();
        vm.roll(END + 100);
        assertEq(pool.pendingReward(alice), 50 ether);

        vm.prank(alice);
        pool.deposit(0);
        assertEq(syrup.balanceOf(alice), 50 ether);
    }

    function testHiddenDepositAfterEndEarnsNothing() public {
        vm.roll(END + 1);
        _stake(alice, 100 ether);
        vm.roll(END + 1_000);
        assertEq(pool.pendingReward(alice), 0);
        vm.prank(alice);
        pool.withdraw(100 ether);
        assertEq(syrup.balanceOf(alice), 0);
        assertEq(cake.balanceOf(alice), 1_000 ether);
        assertEq(syrup.balanceOf(address(pool)), BUDGET);
    }

    function testHiddenPartialWithdrawChangesTheSplit() public {
        vm.roll(START);
        _stake(alice, 300 ether);
        _stake(bob, 100 ether);

        vm.roll(START + 10);
        vm.prank(alice);
        pool.withdraw(200 ether); // harvests 75, now 100 : 100
        assertEq(syrup.balanceOf(alice), 75 ether);

        vm.roll(START + 20);
        assertEq(pool.pendingReward(alice), 50 ether);
        assertEq(pool.pendingReward(bob), 25 ether + 50 ether);

        // withdraw(0) harvests too.
        vm.prank(bob);
        pool.withdraw(0);
        assertEq(syrup.balanceOf(bob), 75 ether);
        assertEq(pool.totalStaked(), 200 ether);
    }

    function testHiddenAnyoneCanUpdatePoolWithoutChangingPayouts() public {
        vm.roll(START);
        _stake(alice, 100 ether);
        _stake(bob, 100 ether);

        vm.roll(START + 4);
        vm.prank(carol);
        pool.updatePool();
        assertEq(pool.lastRewardBlock(), START + 4);
        // 40 tokens over 200 staked, scaled by 1e12.
        assertEq(pool.accRewardPerShare(), (40 ether * 1e12) / 200 ether);
        pool.updatePool();
        assertEq(pool.accRewardPerShare(), (40 ether * 1e12) / 200 ether);

        vm.roll(START + 8);
        assertEq(pool.pendingReward(alice), 40 ether);
        assertEq(pool.pendingReward(bob), 40 ether);
    }

    function testHiddenUpdateBeforeStartDoesNothing() public {
        _stake(alice, 100 ether);
        vm.roll(START - 1);
        pool.updatePool();
        assertEq(pool.lastRewardBlock(), START);
        assertEq(pool.accRewardPerShare(), 0);
        vm.roll(START + 1);
        assertEq(pool.pendingReward(alice), 10 ether);
    }

    function testHiddenEmergencyWithdrawForfeitsAndFreesTheRate() public {
        vm.roll(START);
        _stake(alice, 100 ether);
        _stake(bob, 100 ether);

        vm.roll(START + 10);
        pool.updatePool();
        vm.prank(alice);
        pool.emergencyWithdraw();

        (uint256 amount, uint256 debt) = pool.userInfo(alice);
        assertEq(amount, 0);
        assertEq(debt, 0);
        assertEq(cake.balanceOf(alice), 1_000 ether);
        assertEq(syrup.balanceOf(alice), 0);
        assertEq(pool.pendingReward(alice), 0);
        assertEq(pool.totalStaked(), 100 ether);

        vm.roll(START + 20);
        // Bob: half of the first 10 blocks, all of the next 10.
        assertEq(pool.pendingReward(bob), 150 ether);

        // Alice can come back and starts from zero.
        _stake(alice, 100 ether);
        assertEq(syrup.balanceOf(alice), 0);
        vm.roll(START + 22);
        assertEq(pool.pendingReward(alice), 10 ether);
    }

    function testHiddenGuards() public {
        vm.prank(carol);
        vm.expectRevert(SyrupPool.NothingStaked.selector);
        pool.emergencyWithdraw();

        vm.prank(carol);
        vm.expectRevert(SyrupPool.InsufficientStake.selector);
        pool.withdraw(1);

        _stake(alice, 100 ether);
        vm.prank(bob);
        vm.expectRevert(SyrupPool.InsufficientStake.selector);
        pool.withdraw(100 ether);

        // Harvesting with nothing staked is a harmless no-op.
        vm.prank(carol);
        pool.deposit(0);
        vm.prank(carol);
        pool.withdraw(0);
        assertEq(syrup.balanceOf(carol), 0);
    }

    function testHiddenOddStakesNeverOverpayTheBudget() public {
        vm.roll(START);
        _stake(alice, 333_333_333_333_333_333);
        _stake(bob, 7 ether + 1);
        _stake(carol, 191 ether + 77);

        vm.roll(START + 37);
        _stake(bob, 3);
        vm.roll(START + 64);
        vm.prank(carol);
        pool.withdraw(50 ether + 5);

        vm.roll(END + 10);
        vm.prank(alice);
        pool.withdraw(333_333_333_333_333_333);
        vm.prank(bob);
        pool.withdraw(7 ether + 4);
        vm.prank(carol);
        pool.withdraw(141 ether + 72);

        uint256 paid = syrup.balanceOf(alice) + syrup.balanceOf(bob) + syrup.balanceOf(carol);
        assertLe(paid, BUDGET);
        // Rounding dust only: less than a millionth of a token stays behind.
        assertLt(BUDGET - paid, 1e12);
        assertEq(syrup.balanceOf(address(pool)), BUDGET - paid);

        assertEq(pool.totalStaked(), 0);
        assertEq(cake.balanceOf(address(pool)), 0);
        assertEq(cake.balanceOf(alice), 1_000 ether);
        assertEq(cake.balanceOf(bob), 1_000 ether);
        assertEq(cake.balanceOf(carol), 1_000 ether);
    }

    function testHiddenStakedBalanceAlwaysMatchesTotalStaked() public {
        vm.roll(START);
        _stake(alice, 120 ether);
        _stake(bob, 80 ether);
        vm.roll(START + 9);
        vm.prank(alice);
        pool.withdraw(20 ether);
        _stake(carol, 55 ether);
        vm.roll(START + 15);
        vm.prank(bob);
        pool.emergencyWithdraw();

        assertEq(pool.totalStaked(), 155 ether);
        assertEq(cake.balanceOf(address(pool)), 155 ether);
        (uint256 a, ) = pool.userInfo(alice);
        (uint256 c, ) = pool.userInfo(carol);
        assertEq(a + c, 155 ether);
    }

    function testHiddenConstructorGuards() public {
        vm.expectRevert(SyrupPool.ZeroAddress.selector);
        new SyrupPool(address(0), address(syrup), PER_BLOCK, START, END);
        vm.expectRevert(SyrupPool.ZeroAddress.selector);
        new SyrupPool(address(cake), address(0), PER_BLOCK, START, END);
        vm.expectRevert(SyrupPool.SameToken.selector);
        new SyrupPool(address(cake), address(cake), PER_BLOCK, START, END);
        vm.expectRevert(SyrupPool.ZeroRewardRate.selector);
        new SyrupPool(address(cake), address(syrup), 0, START, END);
        vm.expectRevert(SyrupPool.InvalidBlockRange.selector);
        new SyrupPool(address(cake), address(syrup), PER_BLOCK, START, START);
    }
}
