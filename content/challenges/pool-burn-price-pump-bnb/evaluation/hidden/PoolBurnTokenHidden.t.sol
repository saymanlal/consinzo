// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PoolBurnToken.sol";

/// Minimal constant product pool: PoolBurnToken against native BNB, no swap fee.
contract HiddenPair {
    PoolBurnToken public immutable token;
    uint256 public reserveToken;
    uint256 public reserveBnb;

    constructor(PoolBurnToken token_) {
        token = token_;
    }

    /// Liquidity is added by sending BNB here; it is not counted as a swap.
    receive() external payable {}

    function sync() public {
        reserveToken = token.balanceOf(address(this));
        reserveBnb = address(this).balance;
    }

    /// Buy tokens with the BNB sent along.
    function buy(address to) external payable returns (uint256 tokensOut) {
        tokensOut = (msg.value * reserveToken) / (reserveBnb + msg.value);
        token.transfer(to, tokensOut);
        sync();
    }

    /// Sell tokens that were transferred to the pool just before this call.
    function sell(address to) external returns (uint256 bnbOut) {
        uint256 tokensIn = token.balanceOf(address(this)) - reserveToken;
        bnbOut = (tokensIn * reserveBnb) / (reserveToken + tokensIn);
        (bool ok,) = to.call{value: bnbOut}("");
        require(ok, "BNB_SEND_FAILED");
        sync();
    }
}

/// The attack in one contract: buy a few tokens, burn almost all pool tokens to make the
/// price explode, then sell the few tokens for nearly all the BNB in the pool.
contract HiddenPumpAttacker {
    PoolBurnToken internal immutable token;
    HiddenPair internal immutable pool;

    constructor(PoolBurnToken token_, HiddenPair pool_) {
        token = token_;
        pool = pool_;
    }

    receive() external payable {}

    function attack() external payable returns (bool burnWorked) {
        uint256 bought = pool.buy{value: msg.value}(address(this));

        // Leave a single token unit in the pool.
        try token.burnPoolTokens(token.balanceOf(address(pool)) - 1) {
            burnWorked = true;
        } catch {}

        token.transfer(address(pool), bought);
        pool.sell(address(this));
    }

    /// Same idea, but in many burns that each respect a per-call limit.
    function attackInSlices(uint256 rounds) external payable returns (uint256 burnsDone) {
        uint256 bought = pool.buy{value: msg.value}(address(this));

        for (uint256 i = 0; i < rounds; i++) {
            uint256 slice = token.maxPoolBurn();
            if (slice == 0) break;
            try token.burnPoolTokens(slice) {
                burnsDone++;
            } catch {
                break;
            }
        }

        token.transfer(address(pool), bought);
        pool.sell(address(this));
    }
}

contract PoolBurnTokenHiddenTest is Test {
    PoolBurnToken internal token;
    HiddenPair internal pool;
    address internal mallory = address(0xBAD);
    address internal carol = address(0xCA401);
    uint256 internal constant SUPPLY = 5_000_000 ether;
    uint256 internal constant POOL_TOKENS = 1_000_000 ether;
    uint256 internal constant POOL_BNB = 1_000 ether;
    uint256 internal constant T0 = 700 days;

    function setUp() public {
        vm.warp(T0);
        token = new PoolBurnToken(SUPPLY);
        pool = new HiddenPair(token);
        token.setPair(address(pool));
        token.transfer(address(pool), POOL_TOKENS);
        vm.deal(address(pool), POOL_BNB);
        pool.sync();
    }

    function testHiddenPumpAndDrainExploitFails() public {
        HiddenPumpAttacker attacker = new HiddenPumpAttacker(token, pool);
        vm.deal(address(this), 1 ether);

        bool burnWorked = attacker.attack{value: 1 ether}();

        assertFalse(burnWorked);
        // Buying and selling straight back returns at most what was paid: no profit.
        assertLe(address(attacker).balance, 1 ether);
        // The pool still holds (at least) all the BNB liquidity providers put in.
        assertGe(address(pool).balance, POOL_BNB);
        assertGe(token.balanceOf(address(pool)), POOL_TOKENS - 1);
        assertEq(token.totalSupply(), SUPPLY);
    }

    function testHiddenSlicedBurnExploitFails() public {
        HiddenPumpAttacker attacker = new HiddenPumpAttacker(token, pool);
        vm.deal(address(this), 1 ether);

        uint256 burnsDone = attacker.attackInSlices{value: 1 ether}(400);

        assertEq(burnsDone, 0);
        assertLe(address(attacker).balance, 1 ether);
        assertGe(address(pool).balance, POOL_BNB);
        assertEq(token.totalSupply(), SUPPLY);
    }

    function testHiddenEoaCannotBurnEvenTinyAmounts() public {
        vm.prank(mallory);
        vm.expectRevert(PoolBurnToken.NotOwner.selector);
        token.burnPoolTokens(1);

        // Not after the cooldown either.
        vm.warp(T0 + 30 days);
        uint256 allowedSize = token.maxPoolBurn();
        vm.prank(carol);
        vm.expectRevert(PoolBurnToken.NotOwner.selector);
        token.burnPoolTokens(allowedSize);

        assertEq(pool.reserveToken(), POOL_TOKENS);
        assertEq(token.nextBurnTime(), 0);
    }

    function testHiddenOwnerCannotSliceAroundTheCap() public {
        token.burnPoolTokens(10_000 ether);

        // A second burn in the same block, the same hour and just before the deadline all fail.
        vm.expectRevert(PoolBurnToken.BurnCooldown.selector);
        token.burnPoolTokens(1);

        vm.warp(T0 + 1 hours);
        vm.expectRevert(PoolBurnToken.BurnCooldown.selector);
        token.burnPoolTokens(9_900 ether);

        vm.warp(T0 + 1 days - 1);
        vm.expectRevert(PoolBurnToken.BurnCooldown.selector);
        token.burnPoolTokens(1);

        assertEq(token.balanceOf(address(pool)), 990_000 ether);
    }

    function testHiddenCapFollowsTheShrinkingPool() public {
        token.burnPoolTokens(10_000 ether);
        assertEq(token.maxPoolBurn(), 9_900 ether);

        vm.warp(T0 + 1 days);
        // Yesterday's limit is too much today.
        vm.expectRevert(PoolBurnToken.BurnTooLarge.selector);
        token.burnPoolTokens(10_000 ether);

        token.burnPoolTokens(9_900 ether);
        assertEq(token.nextBurnTime(), T0 + 2 days);
        assertEq(token.balanceOf(address(pool)), 980_100 ether);
        assertEq(pool.reserveToken(), 980_100 ether);
        assertEq(token.totalSupply(), SUPPLY - 19_900 ether);
    }

    function testHiddenRejectedBurnDoesNotStartCooldown() public {
        vm.expectRevert(PoolBurnToken.BurnTooLarge.selector);
        token.burnPoolTokens(10_000 ether + 1);
        vm.expectRevert(PoolBurnToken.ZeroAmount.selector);
        token.burnPoolTokens(0);
        assertEq(token.nextBurnTime(), 0);

        // The exact maximum is still available right away.
        token.burnPoolTokens(10_000 ether);
        assertEq(token.nextBurnTime(), T0 + 1 days);
    }

    function testHiddenLegitBurnMovesPriceByAtMostAboutOnePercent() public {
        // Carol holds tokens she bought earlier.
        token.transfer(carol, 1_000 ether);

        token.burnPoolTokens(token.maxPoolBurn());

        vm.prank(carol);
        token.transfer(address(pool), 1_000 ether);
        uint256 got = pool.sell(carol);

        // Without the burn: 1000 * 1000 / 1_001_000 = 0.999000999 BNB. With a 1% burn it is
        // about 1% more, never the whole pool.
        assertGt(got, 0.999 ether);
        assertLt(got, 1.02 ether);
        assertGe(address(pool).balance, POOL_BNB - 1.02 ether);
    }

    function testHiddenBurnNeedsAPair() public {
        PoolBurnToken fresh = new PoolBurnToken(1_000 ether);
        vm.expectRevert(PoolBurnToken.PairNotSet.selector);
        fresh.burnPoolTokens(1);

        vm.prank(mallory);
        vm.expectRevert(PoolBurnToken.NotOwner.selector);
        fresh.setPair(address(pool));

        fresh.setPair(address(pool));
        vm.expectRevert(PoolBurnToken.PairAlreadySet.selector);
        fresh.setPair(mallory);
    }
}
