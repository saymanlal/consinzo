// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice Tells an app whether it is running on Base mainnet, Base Sepolia, or elsewhere.
contract NetworkCheck {
    uint256 public constant BASE_MAINNET = 8453;
    uint256 public constant BASE_SEPOLIA = 84532;

    // ---- Live answers for the network this contract runs on ----

    function currentChainId() public view returns (uint256) {
        return block.chainid;
    }

    function isBaseMainnet() external view returns (bool) {
        return isBaseMainnetFor(currentChainId());
    }

    function isBaseSepolia() external view returns (bool) {
        return isBaseSepoliaFor(currentChainId());
    }

    function networkName() external view returns (string memory) {
        return networkNameFor(currentChainId());
    }

    // ---- Pure helpers: same logic, for any chain id ----

    function isBaseMainnetFor(uint256 id) public pure returns (bool) {
        return id == BASE_MAINNET;
    }

    function isBaseSepoliaFor(uint256 id) public pure returns (bool) {
        return id == BASE_SEPOLIA;
    }

    function networkNameFor(uint256 id) public pure returns (string memory) {
        if (isBaseMainnetFor(id)) return "base";
        if (isBaseSepoliaFor(id)) return "base-sepolia";
        return "unknown";
    }
}
