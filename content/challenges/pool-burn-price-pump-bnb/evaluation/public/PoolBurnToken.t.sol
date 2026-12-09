// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PoolBurnToken.sol";

/// Minimal constant product pool: PoolBurnToken against native BNB, no swap fee.
contract MockPair {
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

contract PoolBurnTokenTest is Test {
    PoolBurnToken internal token;
    MockPair internal pool;
    address internal alice = address(0xA11CE);
    address internal mallory = address(0xBAD);
    uint256 internal constant SUPPLY = 2_000_000 ether;
    uint256 internal constant POOL_TOKENS = 1_000_000 ether;
    uint256 internal constant POOL_BNB = 1_000 ether;
    uint256 internal constant T0 = 500 days;

    function setUp() public {
        vm.warp(T0);
        token = new PoolBurnToken(SUPPLY);
        pool = new MockPair(token);
        token.setPair(address(pool));

        // Add liquidity: 1,000,000 PBT and 1,000 BNB.
        token.transfer(address(pool), POOL_TOKENS);
        vm.deal(address(pool), POOL_BNB);
        pool.sync();
    }

    function testTokenBasicsStillWork() public {
        assertEq(token.totalSupply(), SUPPLY);
        assertEq(token.balanceOf(address(pool)), POOL_TOKENS);
        assertEq(token.pair(), address(pool));

        token.transfer(alice, 100 ether);
        vm.prank(alice);
        token.approve(address(this), 40 ether);
        token.transferFrom(alice, mallory, 40 ether);
        assertEq(token.balanceOf(alice), 60 ether);
        assertEq(token.balanceOf(mallory), 40 ether);

        vm.prank(alice);
        vm.expectRevert(PoolBurnToken.InsufficientBalance.selector);
        token.transfer(mallory, 61 ether);
    }

    function testOwnerBurnShrinksPoolAndSupplyAndSyncs() public {
        assertEq(token.maxPoolBurn(), 10_000 ether);

        token.burnPoolTokens(10_000 ether);

        assertEq(token.balanceOf(address(pool)), POOL_TOKENS - 10_000 ether);
        assertEq(token.totalSupply(), SUPPLY - 10_000 ether);
        assertEq(pool.reserveToken(), POOL_TOKENS - 10_000 ether);
        assertEq(pool.reserveBnb(), POOL_BNB);
    }

    function testStrangerCannotBurnPoolTokens() public {
        vm.prank(mallory);
        vm.expectRevert(PoolBurnToken.NotOwner.selector);
        token.burnPoolTokens(1 ether);

        assertEq(token.balanceOf(address(pool)), POOL_TOKENS);
        assertEq(pool.reserveToken(), POOL_TOKENS);
    }

    function testBurnAboveOnePercentIsRejected() public {
        vm.expectRevert(PoolBurnToken.BurnTooLarge.selector);
        token.burnPoolTokens(10_000 ether + 1);

        assertEq(token.balanceOf(address(pool)), POOL_TOKENS);
    }

    function testSecondBurnMustWaitForCooldown() public {
        token.burnPoolTokens(5_000 ether);
        assertEq(token.nextBurnTime(), T0 + 1 days);

        vm.warp(T0 + 1 days - 1);
        vm.expectRevert(PoolBurnToken.BurnCooldown.selector);
        token.burnPoolTokens(1 ether);

        vm.warp(T0 + 1 days);
        token.burnPoolTokens(1 ether);
        assertEq(token.balanceOf(address(pool)), POOL_TOKENS - 5_000 ether - 1 ether);
    }
}
