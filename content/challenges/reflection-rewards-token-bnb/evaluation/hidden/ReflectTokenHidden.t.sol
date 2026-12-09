// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ReflectToken.sol";

contract ReflectTokenHiddenTest is Test {
    ReflectToken token;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address carol = address(0xCA201);
    address pool = address(0x9001);
    address mallory = address(0xBAD);

    uint256 constant SUPPLY = 1_000_000 ether;
    uint256 constant FEE_BPS = 500; // 5%
    uint256 constant TOL = 100;

    function setUp() public {
        token = new ReflectToken(SUPPLY, FEE_BPS);
        token.transfer(alice, 200_000 ether);
        token.transfer(bob, 100_000 ether);
    }

    function _near(uint256 a, uint256 b, uint256 tol, string memory err) internal pure {
        uint256 d = a > b ? a - b : b - a;
        require(d <= tol, err);
    }

    function _fee(uint256 amount) internal pure returns (uint256) {
        return (amount * FEE_BPS) / 10_000;
    }

    function _sum() internal view returns (uint256) {
        return token.balanceOf(address(this)) + token.balanceOf(alice) + token.balanceOf(bob)
            + token.balanceOf(carol) + token.balanceOf(pool) + token.balanceOf(mallory);
    }

    function testHiddenMetadataAndInitialState() public {
        ReflectToken fresh = new ReflectToken(5_000 ether, 0);
        assertEq(fresh.totalSupply(), 5_000 ether);
        assertEq(fresh.balanceOf(address(this)), 5_000 ether);
        assertEq(fresh.totalFees(), 0);
        assertEq(fresh.owner(), address(this));
        assertEq(fresh.reflectionFeeBps(), 0);
        assertFalse(fresh.isExcludedFromReward(address(this)));
    }

    function testHiddenZeroFeeTokenMovesExactAmounts() public {
        ReflectToken fresh = new ReflectToken(1_000 ether, 0);
        fresh.transfer(alice, 100 ether);
        vm.prank(alice);
        fresh.transfer(bob, 33 ether);
        assertEq(fresh.balanceOf(alice), 67 ether);
        assertEq(fresh.balanceOf(bob), 33 ether);
        assertEq(fresh.balanceOf(address(this)), 900 ether);
        assertEq(fresh.totalFees(), 0);
    }

    function testHiddenTransferGuards() public {
        vm.prank(alice);
        vm.expectRevert(ReflectToken.ZeroAddress.selector);
        token.transfer(address(0), 1 ether);

        vm.prank(alice);
        vm.expectRevert(ReflectToken.ZeroAmount.selector);
        token.transfer(bob, 0);

        uint256 aliceBal = token.balanceOf(alice);
        vm.prank(alice);
        vm.expectRevert(ReflectToken.InsufficientBalance.selector);
        token.transfer(bob, aliceBal + 1);

        vm.prank(mallory);
        vm.expectRevert(ReflectToken.InsufficientBalance.selector);
        token.transfer(bob, 1);

        // Sending the whole balance is fine.
        vm.prank(alice);
        token.transfer(carol, aliceBal);
        assertLe(token.balanceOf(alice), TOL);
    }

    function testHiddenTransferFromChargesFeeAndFullAllowance() public {
        vm.prank(alice);
        token.approve(carol, 50_000 ether);

        uint256 bobBefore = token.balanceOf(bob);
        uint256 s = token.totalSupply();
        uint256 amount = 40_000 ether;
        uint256 fee = _fee(amount);

        vm.prank(carol);
        token.transferFrom(alice, bob, amount);

        assertEq(token.allowance(alice, carol), 10_000 ether);
        _near(token.balanceOf(bob), ((bobBefore + amount - fee) * s) / (s - fee), TOL, "transferFrom recipient");

        vm.prank(carol);
        vm.expectRevert(ReflectToken.InsufficientAllowance.selector);
        token.transferFrom(alice, bob, 10_000 ether + 1);

        vm.prank(mallory);
        vm.expectRevert(ReflectToken.InsufficientAllowance.selector);
        token.transferFrom(alice, mallory, 1);
    }

    function testHiddenTotalFeesAccumulate() public {
        uint256 fees = token.totalFees();
        assertEq(fees, _fee(200_000 ether) + _fee(100_000 ether));

        vm.prank(alice);
        token.transfer(bob, 12_345 ether);
        fees += _fee(12_345 ether);
        // A tiny transfer whose fee rounds down to zero.
        vm.prank(alice);
        token.transfer(bob, 19);
        assertEq(token.totalFees(), fees);
        assertEq(token.totalSupply(), SUPPLY);
    }

    function testHiddenExcludingAHolderFreezesItsBalance() public {
        vm.prank(alice);
        token.transfer(carol, 10_000 ether);

        uint256 bobBefore = token.balanceOf(bob);
        token.excludeFromReward(bob);
        assertTrue(token.isExcludedFromReward(bob));
        assertEq(token.balanceOf(bob), bobBefore);

        uint256 aliceBefore = token.balanceOf(alice);
        vm.prank(carol);
        token.transfer(mallory, 5_000 ether);

        assertEq(token.balanceOf(bob), bobBefore);
        assertGt(token.balanceOf(alice), aliceBefore);

        // The excluded holder can still spend, and pays the fee like anyone else.
        vm.prank(bob);
        token.transfer(pool, 1_000 ether);
        assertEq(token.balanceOf(bob), bobBefore - 1_000 ether);
        _near(_sum(), SUPPLY, TOL, "sum after excluded spend");
    }

    function testHiddenExcludedAccountsDoNotDiluteRewards() public {
        // Half of the supply sits in an excluded pool. The fee must be shared only
        // among the other half.
        token.excludeFromReward(pool);
        token.transfer(pool, 500_000 ether);

        uint256 s = token.totalSupply() - token.balanceOf(pool);
        uint256 bobBefore = token.balanceOf(bob);
        uint256 amount = 50_000 ether;
        uint256 fee = _fee(amount);

        vm.prank(alice);
        token.transfer(carol, amount);

        _near(token.balanceOf(bob), (bobBefore * s) / (s - fee), TOL, "fee leaked to excluded pool");
        assertEq(token.balanceOf(pool), 475_000 ether);
    }

    function testHiddenExclusionAccessControlAndErrors() public {
        vm.prank(mallory);
        vm.expectRevert(ReflectToken.NotOwner.selector);
        token.excludeFromReward(mallory);

        vm.expectRevert(ReflectToken.NotExcluded.selector);
        token.includeInReward(pool);

        token.excludeFromReward(pool);
        vm.expectRevert(ReflectToken.AlreadyExcluded.selector);
        token.excludeFromReward(pool);

        vm.prank(mallory);
        vm.expectRevert(ReflectToken.NotOwner.selector);
        token.includeInReward(pool);

        token.includeInReward(pool);
        assertFalse(token.isExcludedFromReward(pool));
        vm.expectRevert(ReflectToken.NotExcluded.selector);
        token.includeInReward(pool);
    }

    function testHiddenExcludedListIsCapped() public {
        for (uint256 i = 0; i < 20; i++) {
            token.excludeFromReward(address(uint160(0x500000 + i)));
        }
        vm.expectRevert(ReflectToken.TooManyExcluded.selector);
        token.excludeFromReward(pool);

        // Removing one from the middle frees a slot and keeps the others excluded.
        token.includeInReward(address(uint160(0x500000 + 7)));
        token.excludeFromReward(pool);
        assertTrue(token.isExcludedFromReward(pool));
        assertTrue(token.isExcludedFromReward(address(uint160(0x500000 + 19))));
        assertFalse(token.isExcludedFromReward(address(uint160(0x500000 + 7))));

        // Transfers still work with a full list.
        vm.prank(alice);
        token.transfer(address(uint160(0x500000 + 3)), 1_000 ether);
        assertEq(token.balanceOf(address(uint160(0x500000 + 3))), 950 ether);
    }

    function testHiddenIncludeAfterActivityKeepsEveryBalance() public {
        token.excludeFromReward(pool);
        token.transfer(pool, 100_000 ether);
        vm.prank(alice);
        token.transfer(carol, 60_000 ether);
        vm.prank(pool);
        token.transfer(bob, 20_000 ether);
        vm.prank(carol);
        token.transfer(pool, 7_000 ether);
        vm.prank(bob);
        token.transfer(alice, 33_333 ether);

        uint256 poolBefore = token.balanceOf(pool);
        uint256 ownerBefore = token.balanceOf(address(this));
        uint256 aliceBefore = token.balanceOf(alice);
        uint256 bobBefore = token.balanceOf(bob);
        uint256 carolBefore = token.balanceOf(carol);
        assertEq(poolBefore, 95_000 ether - 20_000 ether + 6_650 ether);

        token.includeInReward(pool);

        _near(token.balanceOf(pool), poolBefore, TOL, "pool windfall on include");
        _near(token.balanceOf(address(this)), ownerBefore, TOL, "owner moved on include");
        _near(token.balanceOf(alice), aliceBefore, TOL, "alice moved on include");
        _near(token.balanceOf(bob), bobBefore, TOL, "bob moved on include");
        _near(token.balanceOf(carol), carolBefore, TOL, "carol moved on include");
        _near(_sum(), SUPPLY, TOL, "sum after include");

        // The pool earns again, in proportion to its holdings.
        uint256 s = token.totalSupply();
        uint256 fee = _fee(10_000 ether);
        vm.prank(alice);
        token.transfer(carol, 10_000 ether);
        _near(token.balanceOf(pool), (poolBefore * s) / (s - fee), TOL, "pool share after include");

        // Exclude it a second time: the balance freezes at the new, higher value.
        uint256 poolNow = token.balanceOf(pool);
        token.excludeFromReward(pool);
        vm.prank(alice);
        token.transfer(carol, 10_000 ether);
        assertEq(token.balanceOf(pool), poolNow);
        _near(_sum(), SUPPLY, TOL, "sum at the end");
    }

    function testHiddenTokenFromReflection() public {
        assertEq(token.tokenFromReflection(0), 0);
        vm.expectRevert(ReflectToken.AmountExceedsTotalReflections.selector);
        token.tokenFromReflection(type(uint256).max);
    }

    function testHiddenSumOfBalancesStaysAtSupply() public {
        token.excludeFromReward(pool);
        for (uint256 i = 1; i <= 6; i++) {
            vm.prank(alice);
            token.transfer(bob, i * 1_111 ether);
            vm.prank(bob);
            token.transfer(pool, i * 777 ether);
            vm.prank(pool);
            token.transfer(carol, i * 300 ether);
            vm.prank(carol);
            token.transfer(mallory, i * 100 ether + 7);
        }
        _near(_sum(), SUPPLY, TOL, "sum drifted");
        assertEq(token.totalSupply(), SUPPLY);
    }
}
