// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/AntiWhaleToken.sol";

contract AntiWhaleTokenHiddenTest is Test {
    AntiWhaleToken internal token;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);
    address internal carol = address(0xCA201);
    address internal pool = address(0x9001);
    address internal treasury = address(0x7EA5);

    uint256 internal constant SUPPLY = 2_000_000 ether;
    uint256 internal constant MAX_TX = 20_000 ether;
    uint256 internal constant MAX_WALLET = 30_000 ether;

    function setUp() public {
        token = new AntiWhaleToken(SUPPLY, MAX_TX, MAX_WALLET);
        token.setPool(pool, true);
        token.transfer(pool, 1_000_000 ether);
        token.transfer(alice, 30_000 ether);
    }

    function testHiddenWalletLimitBoundaryIsInclusive() public {
        token.transfer(bob, 10_000 ether);
        vm.prank(alice);
        token.transfer(bob, MAX_TX); // bob now holds exactly MAX_WALLET
        assertEq(token.balanceOf(bob), MAX_WALLET);

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxWalletExceeded.selector, MAX_WALLET + 1, MAX_WALLET)
        );
        token.transfer(bob, 1);
        assertEq(token.balanceOf(bob), MAX_WALLET);
        assertEq(token.balanceOf(alice), 10_000 ether);
    }

    function testHiddenBuysFromPoolAreLimited() public {
        vm.prank(pool);
        token.transfer(carol, MAX_TX);
        vm.prank(pool);
        token.transfer(carol, 10_000 ether);
        assertEq(token.balanceOf(carol), MAX_WALLET);

        vm.prank(pool);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxWalletExceeded.selector, MAX_WALLET + 1, MAX_WALLET)
        );
        token.transfer(carol, 1);

        // The size check comes first, so an oversized buy reports MaxTxExceeded.
        vm.prank(pool);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxTxExceeded.selector, MAX_TX + 1, MAX_TX)
        );
        token.transfer(bob, MAX_TX + 1);
        assertEq(token.balanceOf(bob), 0);
    }

    function testHiddenTransferFromIsLimitedToo() public {
        vm.prank(alice);
        token.approve(bob, 100_000 ether);

        vm.prank(bob);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxTxExceeded.selector, MAX_TX + 1, MAX_TX)
        );
        token.transferFrom(alice, carol, MAX_TX + 1);
        assertEq(token.balanceOf(carol), 0);

        vm.prank(bob);
        token.transferFrom(alice, carol, 5_000 ether);
        assertEq(token.balanceOf(carol), 5_000 ether);
        assertEq(token.allowance(alice, bob), 95_000 ether);
    }

    function testHiddenExemptRecipientAndSenderSkipLimits() public {
        token.setLimitExempt(treasury, true);
        vm.prank(alice);
        token.transfer(treasury, 30_000 ether); // above MAX_TX
        assertEq(token.balanceOf(treasury), 30_000 ether);

        token.transfer(treasury, 70_000 ether);
        vm.prank(treasury);
        token.transfer(carol, 100_000 ether); // above both limits, sender is exempt
        assertEq(token.balanceOf(carol), 100_000 ether);

        // Taking the exemption away switches the limits back on for that account.
        token.setLimitExempt(treasury, false);
        token.transfer(treasury, 25_000 ether);
        vm.prank(treasury);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxTxExceeded.selector, 25_000 ether, MAX_TX)
        );
        token.transfer(bob, 25_000 ether);
    }

    function testHiddenLoweredLimitsApplyImmediately() public {
        uint256 floor = token.minLimit();
        assertEq(floor, 2_000 ether);
        token.setLimits(floor, floor); // exactly the floor is allowed
        assertEq(token.maxTxAmount(), floor);
        assertEq(token.maxWalletAmount(), floor);

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(AntiWhaleToken.MaxTxExceeded.selector, floor + 1, floor)
        );
        token.transfer(bob, floor + 1);

        vm.prank(alice);
        token.transfer(bob, floor);
        assertEq(token.balanceOf(bob), floor);

        vm.expectRevert(AntiWhaleToken.LimitTooLow.selector);
        token.setLimits(floor, floor - 1);
        assertEq(token.maxWalletAmount(), floor);
    }

    function testHiddenOnlyOwnerRemovesAndRemovalLocksSettings() public {
        vm.prank(alice);
        vm.expectRevert(AntiWhaleToken.NotOwner.selector);
        token.removeLimits();
        assertTrue(token.limitsActive());

        token.removeLimits();
        vm.expectRevert(AntiWhaleToken.LimitsAlreadyRemoved.selector);
        token.setLimits(MAX_TX, MAX_WALLET);
        assertFalse(token.limitsActive());

        vm.prank(pool);
        token.transfer(carol, 400_000 ether);
        assertEq(token.balanceOf(carol), 400_000 ether);
    }

    function testHiddenSupplyIsConserved() public {
        vm.prank(alice);
        token.transfer(bob, 12_345 ether);
        vm.prank(bob);
        token.transfer(pool, 2_345 ether);
        vm.prank(pool);
        token.transfer(carol, 19_999 ether);

        uint256 sum = token.balanceOf(address(this)) + token.balanceOf(alice) + token.balanceOf(bob)
            + token.balanceOf(carol) + token.balanceOf(pool);
        assertEq(sum, SUPPLY);
        assertEq(token.totalSupply(), SUPPLY);
    }
}
