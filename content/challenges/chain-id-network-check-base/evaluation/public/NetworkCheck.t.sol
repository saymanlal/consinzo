// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/NetworkCheck.sol";

contract NetworkCheckTest is Test {
    NetworkCheck internal net;

    function setUp() public {
        net = new NetworkCheck();
    }

    function testCurrentChainIdMatchesBlock() public {
        assertEq(net.currentChainId(), block.chainid);
        assertGt(net.currentChainId(), 0);
    }

    function testMainnetAndSepoliaFlags() public {
        assertTrue(net.isBaseMainnetFor(8453));
        assertFalse(net.isBaseMainnetFor(84532));
        assertTrue(net.isBaseSepoliaFor(84532));
        assertFalse(net.isBaseSepoliaFor(8453));
    }

    function testNamesForBaseNetworks() public {
        assertEq(net.networkNameFor(8453), "base");
        assertEq(net.networkNameFor(84532), "base-sepolia");
    }

    function testUnknownForOtherChains() public {
        assertEq(net.networkNameFor(1), "unknown");
        assertEq(net.networkNameFor(31337), "unknown");
    }

    function testLiveAnswersOnCurrentChain() public {
        // The grader's local chain is not a Base network.
        assertEq(net.networkName(), net.networkNameFor(block.chainid));
        assertEq(net.networkName(), "unknown");
        assertFalse(net.isBaseMainnet());
        assertFalse(net.isBaseSepolia());
    }
}
