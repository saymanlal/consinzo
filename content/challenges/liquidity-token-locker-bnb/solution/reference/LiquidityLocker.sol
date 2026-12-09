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

    function lock(address token, uint256 amount, uint256 unlockTime) external returns (uint256 id) {
        if (token == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        if (unlockTime <= block.timestamp) revert UnlockTimeInPast();

        uint256 balanceBefore = IBEP20(token).balanceOf(address(this));
        _safeTransferFrom(token, msg.sender, address(this), amount);
        uint256 received = IBEP20(token).balanceOf(address(this)) - balanceBefore;
        if (received == 0) revert ZeroAmount();

        id = ++lockCount;
        locks[id] = Lock({owner: msg.sender, token: token, amount: received, unlockTime: unlockTime, withdrawn: false});
        emit Locked(id, msg.sender, token, received, unlockTime);
    }

    function extendLock(uint256 id, uint256 newUnlockTime) external {
        Lock storage l = _ownedActiveLock(id);
        if (newUnlockTime <= l.unlockTime) revert InvalidUnlockTime();
        l.unlockTime = newUnlockTime;
        emit LockExtended(id, newUnlockTime);
    }

    function transferLockOwnership(uint256 id, address newOwner) external {
        if (newOwner == address(0)) revert ZeroAddress();
        Lock storage l = _ownedActiveLock(id);
        emit LockOwnershipTransferred(id, l.owner, newOwner);
        l.owner = newOwner;
    }

    function withdraw(uint256 id) external {
        Lock storage l = _ownedActiveLock(id);
        if (block.timestamp < l.unlockTime) revert StillLocked();

        l.withdrawn = true;
        emit Withdrawn(id, l.owner, l.amount);
        _safeTransfer(l.token, l.owner, l.amount);
    }

    function _ownedActiveLock(uint256 id) private view returns (Lock storage l) {
        l = locks[id];
        if (l.owner != msg.sender) revert NotLockOwner();
        if (l.withdrawn) revert AlreadyWithdrawn();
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
