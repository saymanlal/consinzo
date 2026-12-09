// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SyrupFarm.sol";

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

/// Joins a farm whose reserve cannot cover the emissions, waits, then leaves with its stake
/// plus whatever "rewards" the farm will pay. Against the vulnerable farm those rewards are
/// other users' deposits.
contract PrincipalSkimmer {
    SyrupFarm internal immutable farm;
    HiddenFarmToken internal immutable token;

    constructor(SyrupFarm farm_, HiddenFarmToken token_) {
        farm = farm_;
        token = token_;
        token_.approve(address(farm_), type(uint256).max);
    }

    function enter(uint256 amount) external {
        farm.deposit(amount);
    }

    function exit() external returns (uint256 balanceAfter) {
        (uint256 staked, ) = farm.userInfo(address(this));
        farm.withdraw(staked);
        return token.balanceOf(address(this));
    }
}

contract SyrupFarmHiddenTest is Test {
    HiddenFarmToken internal token;
    SyrupFarm internal farm;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal mallory = address(0xBAD);

    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant RATE = 1 ether;

    function setUp() public {
        vm.warp(T0);
        token = new HiddenFarmToken();
        farm = new SyrupFarm(IBEP20(address(token)), RATE);

        token.mint(address(this), 1_000_000 ether);
        token.approve(address(farm), type(uint256).max);
        token.mint(alice, 1_000 ether);
        token.mint(bob, 1_000 ether);
        token.mint(mallory, 5_000_000 ether);
        vm.prank(alice);
        token.approve(address(farm), type(uint256).max);
        vm.prank(bob);
        token.approve(address(farm), type(uint256).max);
        vm.prank(mallory);
        token.approve(address(farm), type(uint256).max);
    }

    function testHiddenDonationCannotDiluteRewards() public {
        farm.fund(10_000 ether);
        vm.prank(alice);
        farm.deposit(100 ether);

        // Mallory sends tokens straight to the farm address, without calling deposit.
        vm.prank(mallory);
        token.transfer(address(farm), 4_000_000 ether);

        assertEq(farm.totalStaked(), 100 ether);
        assertEq(farm.rewardReserve(), 10_000 ether);

        vm.warp(T0 + 100);
        assertEq(farm.pendingReward(alice), 100 ether);
        vm.prank(alice);
        farm.harvest();
        assertEq(token.balanceOf(alice), 1_000 ether);
    }

    function testHiddenUnfundedFarmPaysNoRewardsFromStakes() public {
        vm.prank(alice);
        farm.deposit(100 ether);
        vm.prank(bob);
        farm.deposit(100 ether);

        vm.warp(T0 + 50);
        assertEq(farm.pendingReward(alice), 0);
        vm.prank(alice);
        farm.harvest();
        assertEq(token.balanceOf(alice), 900 ether, "no reserve, no rewards");

        vm.prank(alice);
        farm.withdraw(100 ether);
        vm.prank(bob);
        farm.withdraw(100 ether);
        assertEq(token.balanceOf(alice), 1_000 ether);
        assertEq(token.balanceOf(bob), 1_000 ether);
        assertEq(token.balanceOf(address(farm)), 0);
    }

    function testHiddenSkimmerCannotTakeOtherUsersStakes() public {
        farm.fund(10 ether); // far less than the emissions below
        vm.prank(alice);
        farm.deposit(1_000 ether);
        vm.prank(bob);
        farm.deposit(1_000 ether);

        PrincipalSkimmer bot = new PrincipalSkimmer(farm, token);
        token.mint(address(bot), 2_000 ether);
        bot.enter(2_000 ether);

        vm.warp(T0 + 1_000); // 1000 tokens "emitted", only 10 funded
        uint256 botBalance = bot.exit();

        // The bot holds half of the stake, so it gets half of the 10 funded tokens. No more.
        assertEq(botBalance, 2_005 ether);
        assertEq(farm.rewardReserve(), 0);

        vm.prank(alice);
        farm.withdraw(1_000 ether);
        vm.prank(bob);
        farm.withdraw(1_000 ether);
        assertEq(token.balanceOf(alice), 1_002.5 ether);
        assertEq(token.balanceOf(bob), 1_002.5 ether);
        assertEq(farm.totalStaked(), 0);
    }

    function testHiddenReserveRunsOutThenRefills() public {
        farm.fund(50 ether);
        vm.prank(alice);
        farm.deposit(200 ether);

        vm.warp(T0 + 100);
        assertEq(farm.pendingReward(alice), 50 ether, "capped by the reserve");
        vm.prank(alice);
        farm.harvest();
        assertEq(token.balanceOf(alice), 850 ether);
        assertEq(farm.rewardReserve(), 0);

        vm.warp(T0 + 200);
        assertEq(farm.pendingReward(alice), 0);

        farm.fund(30 ether); // the dry period before this call is not paid later
        vm.warp(T0 + 210);
        assertEq(farm.pendingReward(alice), 10 ether);
        vm.warp(T0 + 500);
        assertEq(farm.pendingReward(alice), 30 ether);
        vm.prank(alice);
        farm.withdraw(200 ether);
        assertEq(token.balanceOf(alice), 1_080 ether);
        assertEq(token.balanceOf(address(farm)), 0);
    }

    function testHiddenIdleTimeDoesNotSpendTheReserve() public {
        farm.fund(1_000 ether);
        vm.warp(T0 + 500); // nobody is staked
        vm.prank(alice);
        farm.deposit(100 ether);
        assertEq(farm.rewardReserve(), 1_000 ether);
        assertEq(farm.pendingReward(alice), 0);

        vm.warp(T0 + 510);
        assertEq(farm.pendingReward(alice), 10 ether);
    }

    function testHiddenLateJoinerGetsNoPastRewards() public {
        farm.fund(10_000 ether);
        vm.prank(alice);
        farm.deposit(100 ether);
        vm.warp(T0 + 100);
        vm.prank(bob);
        farm.deposit(100 ether);
        vm.warp(T0 + 200);

        assertEq(farm.pendingReward(alice), 150 ether);
        assertEq(farm.pendingReward(bob), 50 ether);

        // A second deposit pays out what was pending and keeps earning.
        vm.prank(alice);
        farm.deposit(100 ether);
        assertEq(token.balanceOf(alice), 800 ether + 150 ether);
        assertEq(farm.pendingReward(alice), 0);
        assertEq(farm.totalStaked(), 300 ether);
        assertEq(farm.rewardReserve(), 9_800 ether);
    }

    function testHiddenFarmAlwaysHoldsStakesPlusReserve() public {
        farm.fund(777 ether);
        vm.prank(alice);
        farm.deposit(333 ether);
        vm.warp(T0 + 7);
        vm.prank(bob);
        farm.deposit(101 ether);
        vm.prank(mallory);
        token.transfer(address(farm), 5 ether); // stray donation
        vm.warp(T0 + 19);
        vm.prank(alice);
        farm.withdraw(33 ether);
        vm.warp(T0 + 40);
        vm.prank(bob);
        farm.harvest();

        assertGe(token.balanceOf(address(farm)), farm.totalStaked() + farm.rewardReserve());
        assertEq(farm.totalStaked(), 401 ether);

        vm.warp(T0 + 5_000); // long after the reserve is used up
        vm.prank(alice);
        farm.withdraw(300 ether);
        vm.prank(bob);
        farm.withdraw(101 ether);

        assertEq(farm.totalStaked(), 0);
        assertEq(farm.rewardReserve(), 0);
        // All 777 funded tokens were paid out, apart from rounding dust.
        uint256 paid = token.balanceOf(alice) + token.balanceOf(bob) - 2_000 ether;
        assertLe(paid, 777 ether);
        assertGe(paid, 777 ether - 1e6);
    }
}
