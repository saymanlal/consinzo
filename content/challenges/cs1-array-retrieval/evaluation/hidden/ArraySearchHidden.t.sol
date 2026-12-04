// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/ArraySearch.sol";

contract ArraySearchHiddenTest is Test {
    function testHiddenEmptyAndBoundsRevert() public {
        ArraySearch s = new ArraySearch();
        vm.expectRevert();
        s.maxValue();
        vm.expectRevert();
        s.at(0);
    }
}
