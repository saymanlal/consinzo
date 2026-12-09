// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SyrupFarm.sol";

/// Minimal BEP-20 used as both the staked token and the reward token.
contract FarmTokenMock {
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

contract SyrupFarmTest is Test {
    FarmTokenMock internal token;
    SyrupFarm internal farm;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    uint256 internal constant T0 = 1_700_000_000;
    uint256 internal constant RATE = 1 ether; // 1 token per second

    function setUp() public {
        vm.warp(T0);
        token = new FarmTokenMock();
        farm = new SyrupFarm(IBEP20(address(token)), RATE); // this test contract is the owner

        token.mint(address(this), 1_000_000 ether);
        token.approve(address(farm), type(uint256).max);
        token.mint(alice, 1_000 ether);
        token.mint(bob, 1_000 ether);
        vm.prank(alice);
        token.approve(address(farm), type(uint256).max);
        vm.prank(bob);
        token.approve(address(farm), type(uint256).max);
    }

    function testFundingIsNotStaking() public {
        farm.fund(10_000 ether);
        assertEq(farm.rewardReserve(), 10_000 ether);
        assertEq(farm.totalStaked(), 0, "reward tokens must not count as stake");

        vm.prank(alice);
        farm.deposit(100 ether);
        assertEq(farm.totalStaked(), 100 ether);
    }

    function testSoloStakerEarnsTheFullRate() public {
        farm.fund(10_000 ether);
        vm.prank(alice);
        farm.deposit(100 ether);

        vm.warp(T0 + 100);
        assertEq(farm.pendingReward(alice), 100 ether, "100 seconds at 1 token per second");

        vm.prank(alice);
        farm.harvest();
        assertEq(token.balanceOf(alice), 900 ether + 100 ether);
        assertEq(farm.rewardReserve(), 9_900 ether);
    }

    function testTwoStakersSplitByStake() public {
        farm.fund(10_000 ether);
        vm.prank(alice);
        farm.deposit(100 ether);
        vm.prank(bob);
        farm.deposit(300 ether);

        vm.warp(T0 + 100);
        assertEq(farm.pendingReward(alice), 25 ether);
        assertEq(farm.pendingReward(bob), 75 ether);
    }

    function testWithdrawPaysStakeAndRewards() public {
        farm.fund(10_000 ether);
        vm.prank(alice);
        farm.deposit(400 ether);

        vm.warp(T0 + 60);
        vm.prank(alice);
        farm.withdraw(400 ether);

        assertEq(token.balanceOf(alice), 1_000 ether + 60 ether);
        assertEq(farm.totalStaked(), 0);
        assertEq(farm.rewardReserve(), 9_940 ether);
    }

    function testInputChecks() public {
        vm.prank(alice);
        vm.expectRevert(SyrupFarm.ZeroAmount.selector);
        farm.deposit(0);

        vm.prank(alice);
        farm.deposit(10 ether);
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(SyrupFarm.InsufficientStake.selector, 10 ether, 11 ether)
        );
        farm.withdraw(11 ether);

        vm.prank(alice);
        vm.expectRevert(SyrupFarm.NotOwner.selector);
        farm.fund(1 ether);
    }
}
