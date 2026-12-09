// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title StakingVault
/// @notice Holds one BEP-20 token for its users. Each user can take out what they put in.
contract StakingVault {
    error ZeroAmount();
    error InsufficientStake(uint256 staked, uint256 requested);
    error TransferFailed();

    event Staked(address indexed user, uint256 requested, uint256 received);
    event Unstaked(address indexed user, uint256 amount);

    IBEP20 public immutable token;

    /// @notice Tokens the vault owes to each user.
    mapping(address => uint256) public stakedOf;
    /// @notice Sum of every user's stake. The vault must always hold at least this much.
    uint256 public totalStaked;

    constructor(IBEP20 token_) {
        token = token_;
    }

    /// @notice Pull `amount` tokens from the caller and credit them to the caller.
    /// @return received The number of tokens credited to the caller.
    function stake(uint256 amount) external returns (uint256 received) {
        if (amount == 0) revert ZeroAmount();

        // TODO: VULNERABLE. The vault trusts `amount`, but a fee-on-transfer token delivers
        // less than `amount`. The user is credited with tokens the vault never received.
        if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        received = amount;

        stakedOf[msg.sender] += received;
        totalStaked += received;
        emit Staked(msg.sender, amount, received);
    }

    /// @notice Send `amount` of the caller's stake back to the caller.
    function unstake(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        uint256 staked = stakedOf[msg.sender];
        if (staked < amount) revert InsufficientStake(staked, amount);

        unchecked {
            stakedOf[msg.sender] = staked - amount;
        }
        totalStaked -= amount;

        if (!token.transfer(msg.sender, amount)) revert TransferFailed();
        emit Unstaked(msg.sender, amount);
    }
}
