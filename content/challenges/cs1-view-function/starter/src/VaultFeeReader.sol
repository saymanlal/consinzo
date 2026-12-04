// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract VaultFeeReader {
    uint256 public feeBps;

    constructor(uint256 _feeBps) {
        require(_feeBps <= 1000, "Max 10%");
        feeBps = _feeBps;
    }

    function quoteFee(uint256 amount) external view returns (uint256) {
        // TODO: return (amount * feeBps) / 10_000
        return 0;
    }

    function quoteNet(uint256 amount) external view returns (uint256) {
        // TODO: return amount - fee
        return 0;
    }
}
