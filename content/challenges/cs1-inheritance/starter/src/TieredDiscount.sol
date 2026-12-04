// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BaseDiscount {
    function discountPct() public pure virtual returns (uint256) {
        return 5;
    }

    function finalPrice(uint256 price) external pure returns (uint256) {
        // TODO: return price minus discountPct()%
        return price;
    }
}

contract ProDiscount is BaseDiscount {
    // TODO: override discountPct() to return 20
}
