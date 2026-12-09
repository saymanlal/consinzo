// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title HandleRegistry
/// @notice First-come, first-served usernames for a social app on Base.
contract HandleRegistry {
    uint256 public constant MIN_LENGTH = 3;
    uint256 public constant MAX_LENGTH = 16;

    mapping(string => address) private _ownerOf;
    mapping(address => string) private _handleOf;

    error HandleTaken();
    error InvalidLength();
    error AlreadyHasHandle();

    /// @notice Claim `handle` for the caller.
    function claim(string calldata handle) external {
        uint256 length = bytes(handle).length;
        if (length < MIN_LENGTH || length > MAX_LENGTH) revert InvalidLength();
        if (_ownerOf[handle] != address(0)) revert HandleTaken();
        if (bytes(_handleOf[msg.sender]).length != 0) revert AlreadyHasHandle();

        _ownerOf[handle] = msg.sender;
        _handleOf[msg.sender] = handle;
    }

    /// @notice The owner of `handle`, or address(0) if nobody has claimed it.
    function ownerOf(string calldata handle) external view returns (address) {
        return _ownerOf[handle];
    }

    /// @notice The handle owned by `account`, or an empty string if it has none.
    function handleOf(address account) external view returns (string memory) {
        return _handleOf[account];
    }
}
