// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/ReflectToken.sol";

contract ReflectTokenTest is Test {
    ReflectToken token;

    address alice = address(0xA11CE);
    address bob = address(0xB0B);
    address carol = address(0xCA201);
    address pool = address(0x9001);
    address pool2 = address(0x9002);

    uint256 constant SUPPLY = 1_000_000 ether;
    uint256 constant FEE_BPS = 200; // 2%
    uint256 constant TOL = 100; // wei of rounding we accept

    function setUp() public {
        token = new ReflectToken(SUPPLY, FEE_BPS);
        token.transfer(alice, 100_000 ether);
        token.transfer(bob, 300_000 ether);
    }

    function _near(uint256 a, uint256 b, uint256 tol, string memory err) internal pure {
        uint256 d = a > b ? a - b : b - a;
        require(d <= tol, err);
    }

    function _fee(uint256 amount) internal pure returns (uint256) {
        return (amount * FEE_BPS) / 10_000;
    }

    /// Supply that still earns reflections: totalSupply minus the excluded pools.
    function _earningSupply() internal view returns (uint256) {
        return token.totalSupply() - token.balanceOf(pool) - token.balanceOf(pool2);
    }

    function testTransferReflectsFeeToHolders() public {
        uint256 ownerBefore = token.balanceOf(address(this));
        uint256 aliceBefore = token.balanceOf(alice);
        uint256 bobBefore = token.balanceOf(bob);
        assertGt(bobBefore, 0);

        uint256 amount = 10_000 ether;
        uint256 fee = _fee(amount);
        uint256 s = token.totalSupply();

        vm.prank(alice);
        token.transfer(carol, amount);

        // Every holder is scaled by s / (s - fee): the fee is shared by holdings.
        _near(token.balanceOf(bob), (bobBefore * s) / (s - fee), TOL, "bob share wrong");
        _near(token.balanceOf(address(this)), (ownerBefore * s) / (s - fee), TOL, "owner share wrong");
        _near(token.balanceOf(alice), ((aliceBefore - amount) * s) / (s - fee), TOL, "sender balance wrong");
        // The recipient gets amount - fee, plus its own share of that same fee.
        _near(token.balanceOf(carol), ((amount - fee) * s) / (s - fee), TOL, "recipient balance wrong");
        assertGe(token.balanceOf(carol), amount - fee);

        uint256 bobGain = token.balanceOf(bob) - bobBefore;
        uint256 ownerGain = token.balanceOf(address(this)) - ownerBefore;
        assertGt(bobGain, 0);
        // Proportional: bobGain / bobBefore == ownerGain / ownerBefore (cross-multiplied, ~1e-15 relative).
        _near(bobGain * ownerBefore, ownerGain * bobBefore, (bobGain * ownerBefore) / 1e15, "gains not proportional");
    }

    function testBalancesSumToTotalSupply() public {
        token.excludeFromReward(pool);
        token.transfer(pool, 40_000 ether);
        vm.prank(alice);
        token.transfer(carol, 12_345 ether);
        vm.prank(bob);
        token.transfer(alice, 77_777 ether);
        vm.prank(pool);
        token.transfer(bob, 10_000 ether);
        vm.prank(carol);
        token.transfer(pool, 1_000 ether);

        uint256 sum = token.balanceOf(address(this)) + token.balanceOf(alice) + token.balanceOf(bob)
            + token.balanceOf(carol) + token.balanceOf(pool);
        _near(sum, token.totalSupply(), 10, "balances do not add up to totalSupply");
    }

    function testExcludedAccountDoesNotEarn() public {
        token.excludeFromReward(pool);
        assertTrue(token.isExcludedFromReward(pool));
        token.transfer(pool, 50_000 ether);
        assertEq(token.balanceOf(pool), 49_000 ether);

        vm.prank(alice);
        token.transfer(bob, 20_000 ether);
        vm.prank(bob);
        token.transfer(carol, 5_000 ether);

        assertEq(token.balanceOf(pool), 49_000 ether);
    }

    function testFourExclusionCombinations() public {
        token.excludeFromReward(pool);
        token.excludeFromReward(pool2);
        token.transfer(pool, 50_000 ether);
        token.transfer(pool2, 50_000 ether);
        vm.prank(alice);
        token.transfer(carol, 1_000 ether);

        uint256 amount;
        uint256 s;
        uint256 aliceBefore;
        uint256 bobBefore;
        uint256 carolBefore;
        uint256 poolBefore;
        uint256 pool2Before;

        // A) normal -> normal
        amount = 10_000 ether;
        s = _earningSupply();
        aliceBefore = token.balanceOf(alice);
        bobBefore = token.balanceOf(bob);
        poolBefore = token.balanceOf(pool);
        vm.prank(alice);
        token.transfer(bob, amount);
        _near(token.balanceOf(alice), ((aliceBefore - amount) * s) / (s - _fee(amount)), TOL, "A sender");
        _near(token.balanceOf(bob), ((bobBefore + amount - _fee(amount)) * s) / (s - _fee(amount)), TOL, "A recipient");
        assertEq(token.balanceOf(pool), poolBefore);

        // B) normal -> excluded
        amount = 10_000 ether;
        s = _earningSupply();
        aliceBefore = token.balanceOf(alice);
        bobBefore = token.balanceOf(bob);
        poolBefore = token.balanceOf(pool);
        vm.prank(alice);
        token.transfer(pool, amount);
        assertEq(token.balanceOf(pool), poolBefore + amount - _fee(amount));
        uint256 tTransfer = amount - _fee(amount);
        _near(token.balanceOf(alice), ((aliceBefore - amount) * (s - tTransfer)) / (s - amount), TOL, "B sender");
        _near(token.balanceOf(bob), (bobBefore * (s - tTransfer)) / (s - amount), TOL, "B holder");

        // C) excluded -> normal
        amount = 5_000 ether;
        tTransfer = amount - _fee(amount);
        s = _earningSupply();
        carolBefore = token.balanceOf(carol);
        poolBefore = token.balanceOf(pool);
        vm.prank(pool);
        token.transfer(carol, amount);
        assertEq(token.balanceOf(pool), poolBefore - amount);
        _near(token.balanceOf(carol), ((carolBefore + tTransfer) * (s + amount)) / (s + tTransfer), TOL, "C recipient");

        // D) excluded -> excluded
        amount = 4_000 ether;
        s = _earningSupply();
        bobBefore = token.balanceOf(bob);
        poolBefore = token.balanceOf(pool);
        pool2Before = token.balanceOf(pool2);
        vm.prank(pool);
        token.transfer(pool2, amount);
        assertEq(token.balanceOf(pool), poolBefore - amount);
        assertEq(token.balanceOf(pool2), pool2Before + amount - _fee(amount));
        // Nobody normal took part, yet holders still earn the fee.
        _near(token.balanceOf(bob), (bobBefore * (s + _fee(amount))) / s, TOL, "D holder");
    }

    function testIncludeAgainGivesNoWindfallAndCountsFees() public {
        uint256 fees = _fee(100_000 ether) + _fee(300_000 ether);

        token.excludeFromReward(pool);
        token.transfer(pool, 50_000 ether);
        fees += _fee(50_000 ether);
        vm.prank(alice);
        token.transfer(carol, 20_000 ether);
        fees += _fee(20_000 ether);
        vm.prank(bob);
        token.transfer(alice, 30_000 ether);
        fees += _fee(30_000 ether);

        uint256 poolBefore = token.balanceOf(pool);
        uint256 ownerBefore = token.balanceOf(address(this));
        uint256 aliceBefore = token.balanceOf(alice);
        uint256 bobBefore = token.balanceOf(bob);
        uint256 carolBefore = token.balanceOf(carol);
        assertEq(poolBefore, 49_000 ether);

        token.includeInReward(pool);
        assertFalse(token.isExcludedFromReward(pool));

        _near(token.balanceOf(pool), poolBefore, 10, "included account got a windfall");
        _near(token.balanceOf(address(this)), ownerBefore, 10, "owner balance moved");
        _near(token.balanceOf(alice), aliceBefore, 10, "alice balance moved");
        _near(token.balanceOf(bob), bobBefore, 10, "bob balance moved");
        _near(token.balanceOf(carol), carolBefore, 10, "carol balance moved");
        assertEq(token.totalFees(), fees);

        // Once included again, the pool earns from the next transfer.
        vm.prank(bob);
        token.transfer(carol, 1_000 ether);
        assertGt(token.balanceOf(pool), poolBefore);
    }
}
