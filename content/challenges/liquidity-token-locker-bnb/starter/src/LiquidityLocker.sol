// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title LiquidityLocker
/// @notice Locks BEP-20 tokens (usually pool LP tokens) until a chosen date.
contract LiquidityLocker {
    struct Lock {
        address owner;
        address token;
        uint256 amount;
        uint256 unlockTime;
        bool withdrawn;
    }

    error ZeroAddress();
    error ZeroAmount();
    error UnlockTimeInPast();
    error InvalidUnlockTime();
    error NotLockOwner();
    error StillLocked();
    error AlreadyWithdrawn();
    error TransferFailed();

    event Locked(uint256 indexed id, address indexed owner, address indexed token, uint256 amount, uint256 unlockTime);
    event LockExtended(uint256 indexed id, uint256 newUnlockTime);
    event LockOwnershipTransferred(uint256 indexed id, address indexed previousOwner, address indexed newOwner);
    event Withdrawn(uint256 indexed id, address indexed owner, uint256 amount);

    uint256 public lockCount;
    mapping(uint256 => Lock) internal locks;

    function getLock(uint256 id) external view returns (Lock memory) {
        return locks[id];
    }

    /// Lock ids start at 1.
    function lock(address token, uint256 amount, uint256 unlockTime) external returns (uint256 id) {
        // TODO:
        // 1. Reject token == address(0) (ZeroAddress), amount == 0 (ZeroAmount)
        //    and unlockTime <= block.timestamp (UnlockTimeInPast).
        // 2. Pull the tokens with _safeTransferFrom. Measure this contract's balance
        //    before and after: some BEP-20 tokens take a fee, so record what actually arrived.
        // 3. Store the Lock under a new id, emit Locked and return the id.
        revert("NOT_IMPLEMENTED");
    }

    function extendLock(uint256 id, uint256 newUnlockTime) external {
        // TODO: Only the lock owner (NotLockOwner), only an active lock (AlreadyWithdrawn),
        // and only to a strictly later time (InvalidUnlockTime).
        revert("NOT_IMPLEMENTED");
    }

    function transferLockOwnership(uint256 id, address newOwner) external {
        // TODO: Only the lock owner, only an active lock, newOwner must not be address(0).
        revert("NOT_IMPLEMENTED");
    }

    function withdraw(uint256 id) external {
        // TODO: Only the lock owner, only once (AlreadyWithdrawn), and only when
        // block.timestamp >= unlockTime (StillLocked). Mark it withdrawn BEFORE sending
        // the full recorded amount to the owner.
        revert("NOT_IMPLEMENTED");
    }

    /// Works with tokens that return `true`, and with older tokens that return nothing.
    function _safeTransfer(address token, address to, uint256 amount) private {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IBEP20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }

    function _safeTransferFrom(address token, address from, address to, uint256 amount) private {
        (bool ok, bytes memory data) =
            token.call(abi.encodeWithSelector(IBEP20.transferFrom.selector, from, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
