// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SpotPriceLender.sol";

/// Minimal BEP-20 used only by the tests.
contract HiddenMockToken {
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

/// Small constant-product pool (x * y = k) with no swap fee, like a PancakeSwap pair.
contract HiddenMockPair {
    HiddenMockToken public collateral;
    HiddenMockToken public stable;
    uint256 public reserveCollateral;
    uint256 public reserveStable;

    constructor(HiddenMockToken collateral_, HiddenMockToken stable_) {
        collateral = collateral_;
        stable = stable_;
    }

    /// Records whatever tokens were sent to the pool as its reserves.
    function sync() external {
        reserveCollateral = collateral.balanceOf(address(this));
        reserveStable = stable.balanceOf(address(this));
    }

    function getReserves() external view returns (uint256, uint256) {
        return (reserveCollateral, reserveStable);
    }

    function swapStableForCollateral(uint256 stableIn) external returns (uint256 collateralOut) {
        stable.transferFrom(msg.sender, address(this), stableIn);
        collateralOut = reserveCollateral - (reserveCollateral * reserveStable) / (reserveStable + stableIn);
        reserveStable += stableIn;
        reserveCollateral -= collateralOut;
        collateral.transfer(msg.sender, collateralOut);
    }

    function swapCollateralForStable(uint256 collateralIn) external returns (uint256 stableOut) {
        collateral.transferFrom(msg.sender, address(this), collateralIn);
        stableOut = reserveStable - (reserveCollateral * reserveStable) / (reserveCollateral + collateralIn);
        reserveCollateral += collateralIn;
        reserveStable -= stableOut;
        stable.transfer(msg.sender, stableOut);
    }
}

/// Price feed the tests control. Stands in for an oracle network.
contract HiddenMockPriceFeed {
    uint256 public price;
    uint256 public updatedAt;

    function setPrice(uint256 price_) external {
        price = price_;
        updatedAt = block.timestamp;
    }

    function setRaw(uint256 price_, uint256 updatedAt_) external {
        price = price_;
        updatedAt = updatedAt_;
    }

    function latestPrice() external view returns (uint256, uint256) {
        return (price, updatedAt);
    }
}

/// Runs the whole price-manipulation attack inside one transaction, the way a
/// flash-loan attacker would: pump the pool, borrow against the fake price, unwind.
contract DrainAttacker {
    SpotPriceLender internal lender;
    HiddenMockPair internal pair;
    HiddenMockToken internal cake;
    HiddenMockToken internal busd;

    constructor(SpotPriceLender lender_, HiddenMockPair pair_, HiddenMockToken cake_, HiddenMockToken busd_) {
        lender = lender_;
        pair = pair_;
        cake = cake_;
        busd = busd_;
        cake.approve(address(lender), type(uint256).max);
        cake.approve(address(pair), type(uint256).max);
        busd.approve(address(pair), type(uint256).max);
    }

    /// Borrows `borrowAmount` if the lender allows it, then sells the bought CAKE back.
    function attack(uint256 stableIn, uint256 collateralToPost, uint256 borrowAmount) external {
        uint256 bought = pair.swapStableForCollateral(stableIn);
        lender.depositCollateral(collateralToPost);
        lender.borrow(borrowAmount);
        pair.swapCollateralForStable(bought);
    }

    /// Same attack, but asks the lender how much it thinks can be borrowed and takes
    /// that (capped by the lender's cash). Never reverts because of the limit.
    function attackGreedy(uint256 stableIn, uint256 collateralToPost) external {
        uint256 bought = pair.swapStableForCollateral(stableIn);
        lender.depositCollateral(collateralToPost);
        uint256 limit = lender.maxBorrow(address(this));
        uint256 cash = busd.balanceOf(address(lender));
        lender.borrow(limit < cash ? limit : cash);
        pair.swapCollateralForStable(bought);
    }
}

contract SpotPriceLenderHiddenTest is Test {
    HiddenMockToken internal cake; // collateral
    HiddenMockToken internal busd; // stablecoin
    HiddenMockPair internal pair;
    HiddenMockPriceFeed internal feed;
    SpotPriceLender internal lender;

    address internal alice = address(0xA11CE);
    address internal attacker = address(0xBAD);
    address internal bob = address(0xB0B);

    uint256 internal constant PRICE = 10 ether; // 1 CAKE = 10 BUSD
    uint256 internal constant LIQUIDITY = 50_000 ether;

    function setUp() public {
        vm.warp(1_700_000_000);
        cake = new HiddenMockToken();
        busd = new HiddenMockToken();

        // Pool: 1,000 CAKE and 10,000 BUSD, so the pool price is also 10 BUSD.
        pair = new HiddenMockPair(cake, busd);
        cake.mint(address(pair), 1_000 ether);
        busd.mint(address(pair), 10_000 ether);
        pair.sync();

        feed = new HiddenMockPriceFeed();
        feed.setPrice(PRICE);

        lender = new SpotPriceLender(address(cake), address(busd), address(pair), address(feed));
        busd.mint(address(lender), LIQUIDITY);

        cake.mint(alice, 200 ether);
        vm.startPrank(alice);
        cake.approve(address(lender), type(uint256).max);
        busd.approve(address(lender), type(uint256).max);
        vm.stopPrank();

        // The attacker owns 100 CAKE and has 90,000 BUSD of short-term capital
        // (on a real chain this would be a flash loan).
        cake.mint(attacker, 100 ether);
        busd.mint(attacker, 90_000 ether);
        vm.startPrank(attacker);
        cake.approve(address(lender), type(uint256).max);
        busd.approve(address(lender), type(uint256).max);
        cake.approve(address(pair), type(uint256).max);
        busd.approve(address(pair), type(uint256).max);
        vm.stopPrank();
    }

    function _fundBob(uint256 cakeAmount) internal {
        cake.mint(bob, cakeAmount);
        vm.startPrank(bob);
        cake.approve(address(lender), type(uint256).max);
        busd.approve(address(lender), type(uint256).max);
        vm.stopPrank();
    }

    function testHiddenExploitStepByStepNoLongerDrains() public {
        uint256 busdBefore = busd.balanceOf(attacker);

        vm.startPrank(attacker);
        uint256 bought = pair.swapStableForCollateral(90_000 ether);
        assertEq(bought, 900 ether);
        lender.depositCollateral(100 ether);

        // At the pumped pool price the 100 CAKE "are worth" 100,000 BUSD.
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.borrow(LIQUIDITY);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.borrow(500 ether + 1);

        // The honest limit still applies.
        lender.borrow(500 ether);
        pair.swapCollateralForStable(bought);
        vm.stopPrank();

        assertEq(busd.balanceOf(address(lender)), LIQUIDITY - 500 ether);
        assertEq(lender.debtOf(attacker), 500 ether);
        // The attacker ends with the 500 BUSD loan and nothing else.
        assertEq(busd.balanceOf(attacker), busdBefore + 500 ether);
    }

    function testHiddenExploitInOneTransactionReverts() public {
        DrainAttacker bot = new DrainAttacker(lender, pair, cake, busd);
        cake.mint(address(bot), 100 ether);
        busd.mint(address(bot), 90_000 ether);

        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        bot.attack(90_000 ether, 100 ether, LIQUIDITY);

        assertEq(busd.balanceOf(address(lender)), LIQUIDITY);
        assertEq(lender.totalDebt(), 0);
        assertEq(busd.balanceOf(address(bot)), 90_000 ether);
        (uint256 reserveCake, uint256 reserveBusd) = pair.getReserves();
        assertEq(reserveCake, 1_000 ether);
        assertEq(reserveBusd, 10_000 ether);
    }

    function testHiddenGreedyExploitGainsOnlyTheHonestLoan() public {
        DrainAttacker bot = new DrainAttacker(lender, pair, cake, busd);
        cake.mint(address(bot), 100 ether);
        busd.mint(address(bot), 90_000 ether);

        bot.attackGreedy(90_000 ether, 100 ether);

        // 100 CAKE at the real price of 10 BUSD supports a 500 BUSD loan, no more.
        assertEq(lender.debtOf(address(bot)), 500 ether);
        assertEq(busd.balanceOf(address(bot)), 90_000 ether + 500 ether);
        assertEq(busd.balanceOf(address(lender)), LIQUIDITY - 500 ether);
        // The loan stays fully backed: 1,000 BUSD of collateral for 500 BUSD of debt.
        assertGe((lender.collateralOf(address(bot)) * PRICE) / 1e18, 2 * lender.debtOf(address(bot)));
    }

    function testHiddenPumpDoesNotFreeCollateralOfABorrower() public {
        vm.startPrank(attacker);
        lender.depositCollateral(100 ether);
        lender.borrow(500 ether);

        // Pump the pool, then try to pull the collateral out from under the loan.
        pair.swapStableForCollateral(90_000 ether);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.withdrawCollateral(99 ether);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.withdrawCollateral(1);
        vm.stopPrank();

        assertEq(lender.collateralOf(attacker), 100 ether);
        assertEq(cake.balanceOf(address(lender)), 100 ether);
    }

    function testHiddenCrashingThePoolDoesNotBlockHonestBorrowers() public {
        // Someone dumps CAKE into the pool: the pool price falls from 10 to 2.5.
        cake.mint(attacker, 1_000 ether);
        vm.prank(attacker);
        pair.swapCollateralForStable(1_000 ether);

        vm.startPrank(alice);
        lender.depositCollateral(100 ether);
        assertEq(lender.maxBorrow(alice), 500 ether);
        lender.borrow(500 ether);
        vm.stopPrank();
        assertEq(lender.debtOf(alice), 500 ether);
    }

    function testHiddenLimitFollowsTheFeed() public {
        vm.prank(alice);
        lender.depositCollateral(100 ether);

        feed.setPrice(12.5 ether);
        assertEq(lender.collateralPrice(), 12.5 ether);
        assertEq(lender.maxBorrow(alice), 625 ether);
        vm.prank(alice);
        lender.borrow(625 ether);

        // The feed drops: no new borrowing and no withdrawals that the debt needs.
        feed.setPrice(8 ether);
        assertEq(lender.maxBorrow(alice), 400 ether);
        vm.startPrank(alice);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.borrow(1);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.withdrawCollateral(1);
        vm.stopPrank();
    }

    function testHiddenPriceAgeBoundary() public {
        vm.prank(alice);
        lender.depositCollateral(100 ether);

        // Exactly MAX_PRICE_AGE old is still accepted.
        vm.warp(block.timestamp + 1 hours);
        assertEq(lender.collateralPrice(), PRICE);
        vm.prank(alice);
        lender.borrow(100 ether);

        vm.warp(block.timestamp + 1);
        vm.expectRevert(SpotPriceLender.StalePrice.selector);
        lender.collateralPrice();
        vm.expectRevert(SpotPriceLender.StalePrice.selector);
        lender.maxBorrow(alice);
        vm.prank(alice);
        vm.expectRevert(SpotPriceLender.StalePrice.selector);
        lender.borrow(1 ether);
        vm.prank(alice);
        vm.expectRevert(SpotPriceLender.StalePrice.selector);
        lender.withdrawCollateral(1 ether);
    }

    function testHiddenStaleFeedDoesNotFallBackToThePool() public {
        vm.warp(block.timestamp + 2 hours);
        vm.startPrank(attacker);
        pair.swapStableForCollateral(90_000 ether);
        lender.depositCollateral(100 ether);
        vm.expectRevert(SpotPriceLender.StalePrice.selector);
        lender.borrow(500 ether);
        vm.stopPrank();
        assertEq(busd.balanceOf(address(lender)), LIQUIDITY);
    }

    function testHiddenZeroFeedPriceIsRejected() public {
        vm.prank(alice);
        lender.depositCollateral(100 ether);
        feed.setPrice(0);

        vm.expectRevert(SpotPriceLender.InvalidPrice.selector);
        lender.collateralPrice();
        vm.prank(alice);
        vm.expectRevert(SpotPriceLender.InvalidPrice.selector);
        lender.borrow(1 ether);
    }

    function testHiddenDebtFreeUserCanAlwaysWithdraw() public {
        vm.prank(alice);
        lender.depositCollateral(150 ether);

        vm.warp(block.timestamp + 3 days);
        vm.prank(alice);
        lender.withdrawCollateral(150 ether);
        assertEq(cake.balanceOf(alice), 200 ether);
        assertEq(lender.collateralOf(alice), 0);
    }

    function testHiddenNormalLifecycleStillWorks() public {
        _fundBob(40 ether);
        vm.startPrank(bob);
        lender.depositCollateral(40 ether);
        assertEq(lender.maxBorrow(bob), 200 ether);
        lender.borrow(120 ether);
        lender.borrow(80 ether);
        assertEq(lender.debtOf(bob), 200 ether);
        assertEq(lender.totalDebt(), 200 ether);

        vm.expectRevert(SpotPriceLender.RepayExceedsDebt.selector);
        lender.repay(200 ether + 1);
        lender.repay(50 ether);
        assertEq(lender.debtOf(bob), 150 ether);
        // 150 BUSD of debt needs 30 CAKE.
        lender.withdrawCollateral(10 ether);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.withdrawCollateral(1);
        lender.repay(150 ether);
        lender.withdrawCollateral(30 ether);
        vm.stopPrank();

        assertEq(cake.balanceOf(bob), 40 ether);
        assertEq(busd.balanceOf(bob), 0);
        assertEq(lender.totalDebt(), 0);
        assertEq(busd.balanceOf(address(lender)), LIQUIDITY);
    }

    function testHiddenInputGuards() public {
        vm.startPrank(alice);
        vm.expectRevert(SpotPriceLender.ZeroAmount.selector);
        lender.depositCollateral(0);
        vm.expectRevert(SpotPriceLender.ZeroAmount.selector);
        lender.borrow(0);
        vm.expectRevert(SpotPriceLender.ZeroAmount.selector);
        lender.repay(0);
        vm.expectRevert(SpotPriceLender.ZeroAmount.selector);
        lender.withdrawCollateral(0);

        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.borrow(1);
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.withdrawCollateral(1);
        vm.stopPrank();
    }

    function testHiddenCannotBorrowMoreThanTheLenderHolds() public {
        _fundBob(20_000 ether);
        vm.startPrank(bob);
        lender.depositCollateral(20_000 ether);
        assertEq(lender.maxBorrow(bob), 100_000 ether);
        vm.expectRevert(SpotPriceLender.InsufficientLiquidity.selector);
        lender.borrow(LIQUIDITY + 1);
        lender.borrow(LIQUIDITY);
        vm.stopPrank();
        assertEq(busd.balanceOf(address(lender)), 0);
    }

    function testHiddenImmutablesAreKept() public {
        assertEq(address(lender.collateralToken()), address(cake));
        assertEq(address(lender.stableToken()), address(busd));
        assertEq(address(lender.pair()), address(pair));
        assertEq(address(lender.priceFeed()), address(feed));
        assertEq(lender.LTV_BPS(), 5_000);
        assertEq(lender.MAX_PRICE_AGE(), 1 hours);
    }
}
