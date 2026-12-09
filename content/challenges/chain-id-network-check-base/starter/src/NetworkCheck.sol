// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice Tells an app whether it is running on Base mainnet, Base Sepolia, or elsewhere.
contract NetworkCheck {
    uint256 public constant BASE_MAINNET = 8453;
    uint256 public constant BASE_SEPOLIA = 84532;

    // ---- Live answers for the network this contract runs on ----

    function currentChainId() public view returns (uint256) {
        // TODO: return the chain id of the current network
        return 0;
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
        // TODO: true only when id is Base mainnet
        return false;
    }

    function isBaseSepoliaFor(uint256 id) public pure returns (bool) {
        // TODO: true only when id is Base Sepolia
        return false;
    }

    function networkNameFor(uint256 id) public pure returns (string memory) {
        // TODO: return "base", "base-sepolia" or "unknown"
        return "";
    }
}
