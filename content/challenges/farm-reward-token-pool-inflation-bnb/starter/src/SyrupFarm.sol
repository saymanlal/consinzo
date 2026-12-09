// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title SyrupFarm
/// @notice Single-pool farm: stake the project token, earn more of the same token.
///         Rewards are paid from a reserve that the owner funds in advance.
contract SyrupFarm {
    error NotOwner();
    error ZeroAmount();
    error InsufficientStake(uint256 staked, uint256 requested);
    error TransferFailed();

    event Funded(uint256 amount);
    event Deposited(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);
    event Harvested(address indexed user, uint256 reward);

    struct UserInfo {
        uint256 amount; // tokens the user has staked
        uint256 rewardDebt; // rewards the user is not entitled to (already paid or before joining)
    }

    uint256 public constant PRECISION = 1e18;

    /// @notice The staked token and the reward token are the same token.
    IBEP20 public immutable token;
    address public immutable owner;
    uint256 public immutable rewardPerSecond;

    /// @notice Rewards earned so far by one staked token, scaled by PRECISION.
    uint256 public accRewardPerShare;
    uint256 public lastRewardTime;

    /// @notice Funded reward tokens that are not yet assigned to stakers.
    uint256 public rewardReserve;

    mapping(address => UserInfo) public userInfo;

    /// @notice Sum of all user stakes.
    // TODO: VULNERABLE. The farm's token balance is not the sum of the stakes. It also holds the
    // reward tokens from fund() and anything a stranger sends to this address.
    function totalStaked() public view returns (uint256) {
        return token.balanceOf(address(this));
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(IBEP20 token_, uint256 rewardPerSecond_) {
        token = token_;
        owner = msg.sender;
        rewardPerSecond = rewardPerSecond_;
        lastRewardTime = block.timestamp;
    }

    /// @notice Owner adds reward tokens to the reserve.
    function fund(uint256 amount) external onlyOwner {
        if (amount == 0) revert ZeroAmount();
        updatePool();
        if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        rewardReserve += amount;
        emit Funded(amount);
    }

    /// @notice Rewards that would be handed to stakers if the pool were updated now.
    // TODO: VULNERABLE. Nothing checks that the reserve can cover these rewards, and nothing
    // ever reduces rewardReserve. Rewards the reserve cannot pay come out of users' stakes.
    function _newRewards() internal view returns (uint256 reward) {
        if (block.timestamp <= lastRewardTime || totalStaked() == 0) return 0;
        reward = (block.timestamp - lastRewardTime) * rewardPerSecond;
    }

    /// @notice Bring accRewardPerShare up to the current block time.
    function updatePool() public {
        uint256 reward = _newRewards();
        if (reward > 0) {
            accRewardPerShare += (reward * PRECISION) / totalStaked();
        }
        lastRewardTime = block.timestamp;
    }

    /// @notice Rewards `account` could harvest right now.
    function pendingReward(address account) external view returns (uint256) {
        UserInfo storage user = userInfo[account];
        uint256 acc = accRewardPerShare;
        uint256 reward = _newRewards();
        if (reward > 0) {
            acc += (reward * PRECISION) / totalStaked();
        }
        return (user.amount * acc) / PRECISION - user.rewardDebt;
    }

    function deposit(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        UserInfo storage user = userInfo[msg.sender];
        updatePool();
        uint256 pending = (user.amount * accRewardPerShare) / PRECISION - user.rewardDebt;

        if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        user.amount += amount;
        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;

        if (pending > 0) {
            if (!token.transfer(msg.sender, pending)) revert TransferFailed();
            emit Harvested(msg.sender, pending);
        }
        emit Deposited(msg.sender, amount);
    }

    function withdraw(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        UserInfo storage user = userInfo[msg.sender];
        if (user.amount < amount) revert InsufficientStake(user.amount, amount);
        updatePool();
        uint256 pending = (user.amount * accRewardPerShare) / PRECISION - user.rewardDebt;

        user.amount -= amount;
        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;

        if (!token.transfer(msg.sender, amount + pending)) revert TransferFailed();
        if (pending > 0) emit Harvested(msg.sender, pending);
        emit Withdrawn(msg.sender, amount);
    }

    function harvest() external {
        UserInfo storage user = userInfo[msg.sender];
        updatePool();
        uint256 pending = (user.amount * accRewardPerShare) / PRECISION - user.rewardDebt;
        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;
        if (pending > 0) {
            if (!token.transfer(msg.sender, pending)) revert TransferFailed();
            emit Harvested(msg.sender, pending);
        }
    }
}
