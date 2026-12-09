// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TokenInfo.sol";

contract TokenInfoTest is Test {
    TokenInfo internal token;

    function setUp() public {
        token = new TokenInfo("Arcade Gold", "AGLD", 1_000_000 ether);
    }

    function testNameAndSymbolComeFromConstructor() public {
        assertEq(token.name(), "Arcade Gold");
        assertEq(token.symbol(), "AGLD");
    }

    function testDecimalsIsEighteenAsUint8() public {
        uint8 d = token.decimals();
        assertEq(uint256(d), 18);
    }

    function testTotalSupplyComesFromConstructor() public {
        assertEq(token.totalSupply(), 1_000_000 ether);
    }

    function testGetOwnerIsDeployerNotViewCaller() public {
        address stranger = address(0xB0B);
        vm.prank(stranger);
        address owner = token.getOwner();
        assertEq(owner, address(this));
        assertNotEq(owner, stranger);
    }
}
