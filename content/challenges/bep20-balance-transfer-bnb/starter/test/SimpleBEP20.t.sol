// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/SimpleBEP20.sol";

contract SimpleBEP20Test is Test {
    SimpleBEP20 internal token;
    uint256 internal constant SUPPLY = 1_000_000 ether;
    address internal alice = address(0xA11CE);

    function setUp() public {
        token = new SimpleBEP20(SUPPLY);
    }

    function testDeployerHoldsFullSupply() public {
        assertEq(token.totalSupply(), SUPPLY);
        assertEq(token.balanceOf(address(this)), SUPPLY);
        assertEq(token.balanceOf(alice), 0);
    }

    function testTransferMovesExactAmount() public {
        bool ok = token.transfer(alice, 250 ether);
        assertTrue(ok, "transfer must return true");
        assertEq(token.balanceOf(alice), 250 ether);
        assertEq(token.balanceOf(address(this)), SUPPLY - 250 ether);
    }

    function testTransferMoreThanBalanceReverts() public {
        vm.expectRevert(
            abi.encodeWithSelector(SimpleBEP20.InsufficientBalance.selector, SUPPLY, SUPPLY + 1)
        );
        token.transfer(alice, SUPPLY + 1);
    }

    function testTransferToZeroAddressReverts() public {
        vm.expectRevert(abi.encodeWithSelector(SimpleBEP20.ZeroAddress.selector));
        token.transfer(address(0), 1 ether);
    }
}
