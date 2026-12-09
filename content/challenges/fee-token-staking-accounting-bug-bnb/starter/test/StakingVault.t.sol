// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/StakingVault.sol";

/// Minimal BEP-20 that takes a fee from every transfer and sends it to a collector.
contract FeeTokenMock {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    uint256 public feeBps;
    address public constant COLLECTOR = address(0xFEE);

    constructor(uint256 feeBps_) {
        feeBps = feeBps_;
    }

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
        uint256 fee = (amount * feeBps) / 10_000;
        balanceOf[from] -= amount;
        balanceOf[to] += amount - fee;
        balanceOf[COLLECTOR] += fee;
    }
}

contract StakingVaultTest is Test {
    FeeTokenMock internal token; // 10% fee on every transfer
    StakingVault internal vault;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        token = new FeeTokenMock(1_000);
        vault = new StakingVault(IBEP20(address(token)));
        token.mint(alice, 10_000 ether);
        token.mint(bob, 10_000 ether);
        vm.prank(alice);
        token.approve(address(vault), type(uint256).max);
        vm.prank(bob);
        token.approve(address(vault), type(uint256).max);
    }

    function testStakeCreditsOnlyWhatArrived() public {
        vm.prank(alice);
        uint256 received = vault.stake(1_000 ether);

        assertEq(received, 900 ether, "stake must return the amount that arrived");
        assertEq(vault.stakedOf(alice), 900 ether);
        assertEq(vault.totalStaked(), 900 ether);
        assertEq(token.balanceOf(address(vault)), 900 ether);
    }

    function testVaultHoldsEverythingItOwes() public {
        vm.prank(alice);
        vault.stake(1_000 ether);
        vm.prank(bob);
        vault.stake(2_500 ether);

        assertEq(vault.totalStaked(), 3_150 ether);
        assertEq(token.balanceOf(address(vault)), vault.totalStaked());
    }

    function testEveryStakerCanLeave() public {
        vm.prank(alice);
        vault.stake(1_000 ether);
        vm.prank(bob);
        vault.stake(1_000 ether);

        vm.prank(alice);
        vault.unstake(900 ether);
        vm.prank(bob);
        vault.unstake(900 ether);

        assertEq(vault.totalStaked(), 0);
        assertEq(token.balanceOf(address(vault)), 0);
        // The token also charges its 10% fee on the way out: 900 - 90 = 810.
        assertEq(token.balanceOf(alice), 9_000 ether + 810 ether);
        assertEq(token.balanceOf(bob), 9_000 ether + 810 ether);
    }

    function testCannotUnstakeMoreThanStake() public {
        vm.prank(alice);
        vault.stake(1_000 ether);

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(StakingVault.InsufficientStake.selector, 900 ether, 900 ether + 1)
        );
        vault.unstake(900 ether + 1);
    }

    function testZeroAmountsRevert() public {
        vm.prank(alice);
        vm.expectRevert(StakingVault.ZeroAmount.selector);
        vault.stake(0);

        vm.prank(alice);
        vm.expectRevert(StakingVault.ZeroAmount.selector);
        vault.unstake(0);
    }
}
