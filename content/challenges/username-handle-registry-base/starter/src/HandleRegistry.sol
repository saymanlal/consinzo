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
        // TODO: Revert with InvalidLength() unless the handle is MIN_LENGTH to MAX_LENGTH bytes long.
        // TODO: Revert with HandleTaken() if the handle already has an owner.
        // TODO: Revert with AlreadyHasHandle() if the caller already owns a handle.
        // TODO: Record the claim in both _ownerOf and _handleOf.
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
