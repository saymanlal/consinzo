// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract BaseDiscount {
    function discountPct() public pure virtual returns (uint256) {
        return 5;
    }

    function finalPrice(uint256 price) external pure returns (uint256) {
        uint256 d = discountPct();
        return price - (price * d) / 100;
    }
}

contract ProDiscount is BaseDiscount {
    function discountPct() public pure override returns (uint256) {
        return 20;
    }
}
