// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/TieredDiscount.sol";

contract TieredDiscountTest is Test {
    function testBaseAndProDiscounts() public {
        BaseDiscount b = new BaseDiscount();
        ProDiscount p = new ProDiscount();
        assertEq(b.finalPrice(1000), 950);
        assertEq(p.finalPrice(1000), 800);
    }
}
