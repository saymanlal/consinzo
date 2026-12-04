// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/VaultFeeReader.sol";

contract VaultFeeReaderTest is Test {
    function testViewQuotes() public {
        VaultFeeReader r = new VaultFeeReader(250); // 2.5%
        assertEq(r.quoteFee(10_000), 250);
        assertEq(r.quoteNet(10_000), 9_750);
    }
}
