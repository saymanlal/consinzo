// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/NetworkCheck.sol";

contract NetworkCheckHiddenTest is Test {
    function testHiddenNearbyIdsAreUnknown() public {
        NetworkCheck net = new NetworkCheck();
        assertEq(net.networkNameFor(84531), "unknown");
        assertEq(net.networkNameFor(8454), "unknown");
        assertEq(net.networkNameFor(8452), "unknown");
        assertEq(net.networkNameFor(0), "unknown");
        assertEq(net.networkNameFor(type(uint256).max), "unknown");
        assertFalse(net.isBaseSepoliaFor(84531));
        assertFalse(net.isBaseMainnetFor(0));
    }

    function testHiddenFlagsAreExclusive() public {
        NetworkCheck net = new NetworkCheck();
        uint256[4] memory ids = [uint256(1), 8453, 84532, 31337];
        for (uint256 i = 0; i < ids.length; i++) {
            assertFalse(net.isBaseMainnetFor(ids[i]) && net.isBaseSepoliaFor(ids[i]));
        }
        assertTrue(net.isBaseMainnetFor(net.BASE_MAINNET()));
        assertTrue(net.isBaseSepoliaFor(net.BASE_SEPOLIA()));
    }

    function testHiddenLiveFlagsAgreeWithHelpers() public {
        NetworkCheck net = new NetworkCheck();
        assertEq(net.isBaseMainnet(), net.isBaseMainnetFor(block.chainid));
        assertEq(net.isBaseSepolia(), net.isBaseSepoliaFor(block.chainid));
    }
}
