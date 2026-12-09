// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/StakingVault.sol";

/// BEP-20 with an adjustable fee on every transfer.
contract HiddenFeeToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    uint256 public feeBps;
    address public constant COLLECTOR = address(0xFEE);

    constructor(uint256 feeBps_) {
        feeBps = feeBps_;
    }

    function setFeeBps(uint256 feeBps_) external {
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

/// Token whose transfers report failure by returning false instead of reverting.
contract HiddenRefusingToken {
    function balanceOf(address) external pure returns (uint256) {
        return 0;
    }

    function transfer(address, uint256) external pure returns (bool) {
        return false;
    }

    function transferFrom(address, address, uint256) external pure returns (bool) {
        return false;
    }
}

/// Stakes and unstakes in a loop, each time asking for everything the vault credited.
/// Against the vulnerable vault every round removes other users' tokens.
contract FeeGapDrainer {
    function run(StakingVault vault, HiddenFeeToken token, uint256 amount, uint256 rounds) external {
        token.approve(address(vault), type(uint256).max);
        for (uint256 i = 0; i < rounds; i++) {
            vault.stake(amount);
            vault.unstake(vault.stakedOf(address(this)));
        }
    }
}

contract StakingVaultHiddenTest is Test {
    HiddenFeeToken internal token;
    StakingVault internal vault;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal mallory = address(0xBAD);

    function setUp() public {
        token = new HiddenFeeToken(1_000); // 10%
        vault = new StakingVault(IBEP20(address(token)));
        token.mint(alice, 10_000 ether);
        token.mint(bob, 10_000 ether);
        token.mint(mallory, 100_000 ether);
        vm.prank(alice);
        token.approve(address(vault), type(uint256).max);
        vm.prank(bob);
        token.approve(address(vault), type(uint256).max);
        vm.prank(mallory);
        token.approve(address(vault), type(uint256).max);
    }

    function testHiddenStakeUnstakeLoopCannotDrainOthers() public {
        vm.prank(alice);
        vault.stake(5_000 ether);
        assertEq(token.balanceOf(address(vault)), 4_500 ether);

        FeeGapDrainer bot = new FeeGapDrainer();
        token.mint(address(bot), 100_000 ether);
        bot.run(vault, token, 5_000 ether, 8);

        // Alice's tokens are all still there and the bot holds no claim on them.
        assertEq(vault.stakedOf(address(bot)), 0);
        assertEq(vault.stakedOf(alice), 4_500 ether);
        assertEq(vault.totalStaked(), 4_500 ether);
        assertEq(token.balanceOf(address(vault)), 4_500 ether);

        vm.prank(alice);
        vault.unstake(4_500 ether);
        assertEq(token.balanceOf(alice), 5_000 ether + 4_050 ether);
        assertEq(token.balanceOf(address(vault)), 0);
    }

    function testHiddenLastStakerIsNotLeftShort() public {
        vm.prank(alice);
        vault.stake(1_000 ether);
        vm.prank(bob);
        vault.stake(1_000 ether);
        vm.prank(mallory);
        vault.stake(1_000 ether);

        // Mallory tries to take the full 1000 she "sent".
        vm.prank(mallory);
        vm.expectRevert(
            abi.encodeWithSelector(StakingVault.InsufficientStake.selector, 900 ether, 1_000 ether)
        );
        vault.unstake(1_000 ether);

        vm.prank(mallory);
        vault.unstake(900 ether);
        vm.prank(alice);
        vault.unstake(900 ether);
        vm.prank(bob);
        vault.unstake(900 ether); // the last one out is still paid in full
        assertEq(token.balanceOf(address(vault)), 0);
        assertEq(vault.totalStaked(), 0);
    }

    function testHiddenFeeChangesBetweenStakes() public {
        vm.prank(alice);
        vault.stake(1_000 ether); // 10% -> 900
        token.setFeeBps(2_500);
        vm.prank(bob);
        uint256 received = vault.stake(1_000 ether); // 25% -> 750
        assertEq(received, 750 ether);
        token.setFeeBps(0);
        vm.prank(mallory);
        received = vault.stake(1_000 ether); // no fee -> 1000
        assertEq(received, 1_000 ether);

        assertEq(vault.stakedOf(alice), 900 ether);
        assertEq(vault.stakedOf(bob), 750 ether);
        assertEq(vault.stakedOf(mallory), 1_000 ether);
        assertEq(vault.totalStaked(), 2_650 ether);
        assertEq(token.balanceOf(address(vault)), 2_650 ether);
    }

    function testHiddenPartialUnstakeKeepsBooksExact() public {
        vm.prank(alice);
        vault.stake(2_000 ether); // 1800 credited
        vm.prank(alice);
        vault.unstake(300 ether);
        assertEq(vault.stakedOf(alice), 1_500 ether);
        assertEq(vault.totalStaked(), 1_500 ether);
        assertEq(token.balanceOf(address(vault)), 1_500 ether);

        vm.prank(alice);
        vault.stake(1_000 ether); // 900 more
        assertEq(vault.stakedOf(alice), 2_400 ether);
        assertEq(token.balanceOf(address(vault)), vault.totalStaked());
    }

    function testHiddenStakeThatDeliversNothingReverts() public {
        token.setFeeBps(10_000); // the token keeps everything
        vm.prank(alice);
        vm.expectRevert(StakingVault.ZeroAmount.selector);
        vault.stake(1_000 ether);
        assertEq(vault.stakedOf(alice), 0);
        assertEq(vault.totalStaked(), 0);
    }

    function testHiddenDustStakeWithRoundedDownFee() public {
        // 10% of 9 wei rounds down to 0, so all 9 wei arrive.
        vm.prank(alice);
        uint256 received = vault.stake(9);
        assertEq(received, 9);
        assertEq(vault.stakedOf(alice), 9);
        assertEq(token.balanceOf(address(vault)), 9);
    }

    function testHiddenPlainTokenStillWorks() public {
        HiddenFeeToken plain = new HiddenFeeToken(0);
        StakingVault plainVault = new StakingVault(IBEP20(address(plain)));
        plain.mint(alice, 100 ether);
        vm.prank(alice);
        plain.approve(address(plainVault), 100 ether);
        vm.prank(alice);
        uint256 received = plainVault.stake(100 ether);
        assertEq(received, 100 ether);
        vm.prank(alice);
        plainVault.unstake(100 ether);
        assertEq(plain.balanceOf(alice), 100 ether);
        assertEq(plainVault.totalStaked(), 0);
    }

    function testHiddenFalseReturnIsRejected() public {
        HiddenRefusingToken refusing = new HiddenRefusingToken();
        StakingVault refusingVault = new StakingVault(IBEP20(address(refusing)));
        vm.prank(alice);
        vm.expectRevert(StakingVault.TransferFailed.selector);
        refusingVault.stake(1 ether);
        assertEq(refusingVault.totalStaked(), 0);
    }
}
