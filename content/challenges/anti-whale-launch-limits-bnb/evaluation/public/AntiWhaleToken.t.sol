// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/AntiWhaleToken.sol";

contract AntiWhaleTokenTest is Test {
    AntiWhaleToken internal token;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal pool = address(0x9001);

    uint256 internal constant SUPPLY = 1_000_000 ether;
    uint256 internal constant MAX_TX = 10_000 ether; // 1% of supply
    uint256 internal constant MAX_WALLET = 20_000 ether; // 2% of supply

    function setUp() public {
        // The test contract deploys the token, so it is the owner and is limit-exempt.
        token = new AntiWhaleToken(SUPPLY, MAX_TX, MAX_WALLET);
        token.setPool(pool, true);
        token.transfer(pool, 500_000 ether);
        token.transfer(alice, 15_000 ether);
    }

    function testInitialSettings() public {
        assertEq(token.maxTxAmount(), MAX_TX);
        assertEq(token.maxWalletAmount(), MAX_WALLET);
        assertTrue(token.limitsActive());
        assertTrue(token.isLimitExempt(address(this)));
        assertEq(token.minLimit(), 1_000 ether);
        assertEq(token.balanceOf(pool), 500_000 ether);
    }

    function testTransferInsideLimitsWorks() public {
        vm.prank(alice);
        token.transfer(bob, MAX_TX);
        assertEq(token.balanceOf(bob), MAX_TX);
        assertEq(token.balanceOf(alice), 5_000 ether);
    }

    function testTransferAboveMaxTxReverts() public {
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxTxExceeded.selector, MAX_TX + 1, MAX_TX)
        );
        token.transfer(bob, MAX_TX + 1);
        assertEq(token.balanceOf(bob), 0);
    }

    function testTransferAboveMaxWalletReverts() public {
        token.transfer(bob, 15_000 ether); // owner is exempt, so this is allowed
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(
                AntiWhaleToken.MaxWalletExceeded.selector, 20_000 ether + 1, MAX_WALLET
            )
        );
        token.transfer(bob, 5_000 ether + 1);
        assertEq(token.balanceOf(bob), 15_000 ether);
    }

    function testPoolMayHoldMoreButSellsAreStillSizeLimited() public {
        vm.prank(alice);
        token.transfer(pool, MAX_TX); // pool already holds far more than MAX_WALLET
        assertEq(token.balanceOf(pool), 510_000 ether);

        token.transfer(bob, 15_000 ether);
        vm.prank(bob);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxTxExceeded.selector, MAX_TX + 1, MAX_TX)
        );
        token.transfer(pool, MAX_TX + 1);
    }

    function testSetLimits() public {
        token.setLimits(30_000 ether, 50_000 ether);
        assertEq(token.maxTxAmount(), 30_000 ether);
        assertEq(token.maxWalletAmount(), 50_000 ether);

        vm.expectRevert(AntiWhaleToken.LimitTooLow.selector);
        token.setLimits(1_000 ether - 1, 50_000 ether);

        vm.prank(alice);
        vm.expectRevert(AntiWhaleToken.NotOwner.selector);
        token.setLimits(30_000 ether, 50_000 ether);
    }

    function testRemoveLimitsIsPermanent() public {
        token.removeLimits();
        assertFalse(token.limitsActive());

        vm.prank(alice);
        token.transfer(bob, 15_000 ether); // above the old max transfer size
        assertEq(token.balanceOf(bob), 15_000 ether);

        vm.expectRevert(AntiWhaleToken.LimitsAlreadyRemoved.selector);
        token.removeLimits();
    }
}
