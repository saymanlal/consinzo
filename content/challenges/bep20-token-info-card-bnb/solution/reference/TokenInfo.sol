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
        _owner = msg.sender;
    }

    function name() external view returns (string memory) {
        return _name;
    }

    function symbol() external view returns (string memory) {
        return _symbol;
    }

    function decimals() external pure returns (uint8) {
        return 18;
    }

    function totalSupply() external view returns (uint256) {
        return _totalSupply;
    }

    /// @notice BEP-20 specific: the owner of the token contract (the deployer).
    function getOwner() external view returns (address) {
        return _owner;
    }
}
