// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title TokenInfo
/// @notice The read-only metadata half of a BEP-20 token. No transfers here.
contract TokenInfo {
    string private _name;
    string private _symbol;
    uint256 private _totalSupply;
    address private _owner;

    constructor(string memory name_, string memory symbol_, uint256 totalSupply_) {
        _name = name_;
        _symbol = symbol_;
        _totalSupply = totalSupply_;
        // TODO: remember who deployed this token in `_owner`
    }

    function name() external view returns (string memory) {
        // TODO: return the token name
        return "";
    }

    function symbol() external view returns (string memory) {
        // TODO: return the token symbol
        return "";
    }

    function decimals() external pure returns (uint8) {
        // TODO: BEP-20 tokens here always use 18 decimals
        return 0;
    }

    function totalSupply() external view returns (uint256) {
        // TODO: return the total supply given to the constructor
        return 0;
    }

    /// @notice BEP-20 specific: the owner of the token contract (the deployer).
    function getOwner() external view returns (address) {
        // TODO: return the deployer, not the caller of this function
        return address(0);
    }
}
