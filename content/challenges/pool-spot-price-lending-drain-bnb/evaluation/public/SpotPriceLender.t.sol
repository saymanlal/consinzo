// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SpotPriceLender.sol";

/// Minimal BEP-20 used only by the tests.
contract MockToken {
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
contract MockPair {
    MockToken public collateral;
    MockToken public stable;
    uint256 public reserveCollateral;
    uint256 public reserveStable;

    constructor(MockToken collateral_, MockToken stable_) {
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
contract MockPriceFeed {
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

contract SpotPriceLenderTest is Test {
    MockToken internal cake; // collateral
    MockToken internal busd; // stablecoin
    MockPair internal pair;
    MockPriceFeed internal feed;
    SpotPriceLender internal lender;

    address internal alice = address(0xA11CE);
    address internal attacker = address(0xBAD);

    uint256 internal constant PRICE = 10 ether; // 1 CAKE = 10 BUSD
    uint256 internal constant LIQUIDITY = 50_000 ether;

    function setUp() public {
        vm.warp(1_700_000_000);
        cake = new MockToken();
        busd = new MockToken();

        // Pool: 1,000 CAKE and 10,000 BUSD, so the pool price is also 10 BUSD.
        pair = new MockPair(cake, busd);
        cake.mint(address(pair), 1_000 ether);
        busd.mint(address(pair), 10_000 ether);
        pair.sync();

        feed = new MockPriceFeed();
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

    function testBorrowUpToHalfTheCollateralValue() public {
        vm.startPrank(alice);
        lender.depositCollateral(100 ether);
        assertEq(lender.collateralOf(alice), 100 ether);
        // 100 CAKE x 10 BUSD = 1,000 BUSD of value, 50% of it can be borrowed.
        assertEq(lender.maxBorrow(alice), 500 ether);

        lender.borrow(500 ether);
        assertEq(busd.balanceOf(alice), 500 ether);
        assertEq(lender.debtOf(alice), 500 ether);
        assertEq(lender.totalDebt(), 500 ether);

        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.borrow(1);
        vm.stopPrank();
    }

    function testRepayThenWithdraw() public {
        vm.startPrank(alice);
        lender.depositCollateral(100 ether);
        lender.borrow(300 ether);

        // 300 BUSD of debt needs 60 CAKE, so only 40 CAKE are free.
        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.withdrawCollateral(40 ether + 1);
        lender.withdrawCollateral(40 ether);

        lender.repay(300 ether);
        assertEq(lender.debtOf(alice), 0);
        lender.withdrawCollateral(60 ether);
        vm.stopPrank();

        assertEq(cake.balanceOf(alice), 200 ether);
        assertEq(busd.balanceOf(address(lender)), LIQUIDITY);
    }

    function testPoolTradesDoNotMoveTheLendersPrice() public {
        assertEq(lender.collateralPrice(), PRICE);

        // A big buy pushes the pool price from 10 to 1,000 BUSD per CAKE.
        vm.prank(attacker);
        pair.swapStableForCollateral(90_000 ether);
        (uint256 reserveCake, uint256 reserveBusd) = pair.getReserves();
        assertEq((reserveBusd * 1e18) / reserveCake, 1_000 ether);

        // The lender must still value CAKE at the feed price.
        assertEq(lender.collateralPrice(), PRICE);
    }

    function testPumpingThePoolDoesNotRaiseTheBorrowLimit() public {
        vm.startPrank(attacker);
        pair.swapStableForCollateral(90_000 ether);
        lender.depositCollateral(100 ether);
        assertEq(lender.maxBorrow(attacker), 500 ether);

        vm.expectRevert(SpotPriceLender.InsufficientCollateral.selector);
        lender.borrow(LIQUIDITY);
        vm.stopPrank();

        assertEq(busd.balanceOf(address(lender)), LIQUIDITY);
    }

    function testStaleFeedPriceIsRejected() public {
        vm.prank(alice);
        lender.depositCollateral(100 ether);

        vm.warp(block.timestamp + 1 hours + 1);
        vm.prank(alice);
        vm.expectRevert(SpotPriceLender.StalePrice.selector);
        lender.borrow(100 ether);

        feed.setPrice(PRICE);
        vm.prank(alice);
        lender.borrow(100 ether);
        assertEq(lender.debtOf(alice), 100 ether);
    }
}
