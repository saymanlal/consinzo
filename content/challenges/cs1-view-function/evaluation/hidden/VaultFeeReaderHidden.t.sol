// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/VaultFeeReader.sol";

contract VaultFeeReaderHiddenTest is Test {
    function testHiddenPrecisionAndZero() public {
        VaultFeeReader r = new VaultFeeReader(300); // 3%
        assertEq(r.quoteFee(500), 15);
        assertEq(r.quoteNet(500), 485);
        assertEq(r.quoteFee(0), 0);
    }
}
