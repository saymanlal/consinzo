// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TokenInfo.sol";

contract TokenInfoHiddenTest is Test {
    function testHiddenOwnerIsWhoeverDeployed() public {
        address launchpad = address(0x1A0C);
        vm.prank(launchpad);
        TokenInfo token = new TokenInfo("Launch", "LNCH", 5);
        assertEq(token.getOwner(), launchpad);
        assertNotEq(token.getOwner(), address(this));
        vm.prank(address(0xCAFE));
        assertEq(token.getOwner(), launchpad);
    }

    function testHiddenEachTokenKeepsItsOwnValues() public {
        TokenInfo a = new TokenInfo("Alpha Points", "ALP", 0);
        TokenInfo b = new TokenInfo("", "B", type(uint256).max);
        assertEq(a.name(), "Alpha Points");
        assertEq(a.symbol(), "ALP");
        assertEq(a.totalSupply(), 0);
        assertEq(b.name(), "");
        assertEq(b.symbol(), "B");
        assertEq(b.totalSupply(), type(uint256).max);
        assertEq(uint256(a.decimals()), 18);
        assertEq(uint256(b.decimals()), 18);
    }
}
