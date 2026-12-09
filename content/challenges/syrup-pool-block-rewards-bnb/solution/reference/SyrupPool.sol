// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @notice The few BEP-20 functions the pool needs.
interface IBEP20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/// @title SyrupPool
/// @notice Stake one BEP-20 token and earn another. A fixed number of reward tokens is
///         released every block between startBlock and endBlock and shared among stakers
///         in proportion to their stake.
contract SyrupPool {
    error ZeroAddress();
    error SameToken();
    error ZeroRewardRate();
    error InvalidBlockRange();
    error InsufficientStake();
    error NothingStaked();
    error TransferFailed();

    event Deposit(address indexed user, uint256 amount);
    event Withdraw(address indexed user, uint256 amount);
    event Harvest(address indexed user, uint256 reward);
    event EmergencyWithdraw(address indexed user, uint256 amount);

    struct UserInfo {
        uint256 amount; // staked tokens
        uint256 rewardDebt; // rewards this stake was already paid, or never earned
    }

    /// @notice Scaling factor that keeps precision in accRewardPerShare.
    uint256 public constant PRECISION = 1e12;

    IBEP20 public immutable stakedToken;
    IBEP20 public immutable rewardToken;
    uint256 public immutable rewardPerBlock;
    uint256 public immutable startBlock;
    uint256 public immutable endBlock;

    /// @notice Last block whose rewards are already counted in accRewardPerShare.
    uint256 public lastRewardBlock;
    /// @notice Rewards earned so far by ONE staked token, multiplied by PRECISION.
    uint256 public accRewardPerShare;
    /// @notice Sum of all stakes.
    uint256 public totalStaked;

    mapping(address => UserInfo) public userInfo;

    constructor(
        address stakedToken_,
        address rewardToken_,
        uint256 rewardPerBlock_,
        uint256 startBlock_,
        uint256 endBlock_
    ) {
        if (stakedToken_ == address(0) || rewardToken_ == address(0)) revert ZeroAddress();
        if (stakedToken_ == rewardToken_) revert SameToken();
        if (rewardPerBlock_ == 0) revert ZeroRewardRate();
        if (endBlock_ <= startBlock_) revert InvalidBlockRange();

        stakedToken = IBEP20(stakedToken_);
        rewardToken = IBEP20(rewardToken_);
        rewardPerBlock = rewardPerBlock_;
        startBlock = startBlock_;
        endBlock = endBlock_;
        lastRewardBlock = startBlock_;
    }

    /// @notice Rewards `account` could collect right now.
    function pendingReward(address account) external view returns (uint256) {
        UserInfo storage user = userInfo[account];
        uint256 acc = accRewardPerShare;
        if (block.number > lastRewardBlock && totalStaked != 0) {
            uint256 reward = _getMultiplier(lastRewardBlock, block.number) * rewardPerBlock;
            acc += (reward * PRECISION) / totalStaked;
        }
        return (user.amount * acc) / PRECISION - user.rewardDebt;
    }

    /// @notice Brings accRewardPerShare up to the current block. Anyone may call it.
    function updatePool() public {
        if (block.number <= lastRewardBlock) return;
        if (totalStaked == 0) {
            // Nobody to pay: these blocks' rewards are simply not handed out.
            lastRewardBlock = block.number;
            return;
        }
        uint256 reward = _getMultiplier(lastRewardBlock, block.number) * rewardPerBlock;
        accRewardPerShare += (reward * PRECISION) / totalStaked;
        lastRewardBlock = block.number;
    }

    /// @notice Stake `amount` tokens. Pays out pending rewards first. `deposit(0)` only harvests.
    function deposit(uint256 amount) external {
        UserInfo storage user = userInfo[msg.sender];
        updatePool();
        _harvest(user);

        if (amount > 0) {
            user.amount += amount;
            totalStaked += amount;
            if (!stakedToken.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        }
        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;
        emit Deposit(msg.sender, amount);
    }

    /// @notice Unstake `amount` tokens. Pays out pending rewards first.
    function withdraw(uint256 amount) external {
        UserInfo storage user = userInfo[msg.sender];
        if (amount > user.amount) revert InsufficientStake();
        updatePool();
        _harvest(user);

        if (amount > 0) {
            user.amount -= amount;
            totalStaked -= amount;
            if (!stakedToken.transfer(msg.sender, amount)) revert TransferFailed();
        }
        user.rewardDebt = (user.amount * accRewardPerShare) / PRECISION;
        emit Withdraw(msg.sender, amount);
    }

    /// @notice Take the whole stake back and give up all pending rewards.
    ///         Does not touch the reward maths, so it works even if rewards are broken.
    function emergencyWithdraw() external {
        UserInfo storage user = userInfo[msg.sender];
        uint256 amount = user.amount;
        if (amount == 0) revert NothingStaked();

        user.amount = 0;
        user.rewardDebt = 0;
        totalStaked -= amount;
        if (!stakedToken.transfer(msg.sender, amount)) revert TransferFailed();
        emit EmergencyWithdraw(msg.sender, amount);
    }

    /// @dev Pays the caller's pending rewards. Call it after updatePool().
    function _harvest(UserInfo storage user) internal {
        if (user.amount == 0) return;
        uint256 pending = (user.amount * accRewardPerShare) / PRECISION - user.rewardDebt;
        if (pending > 0) {
            if (!rewardToken.transfer(msg.sender, pending)) revert TransferFailed();
            emit Harvest(msg.sender, pending);
        }
    }

    /// @dev Number of reward-paying blocks in (from, to], never counting blocks after endBlock.
    function _getMultiplier(uint256 from, uint256 to) internal view returns (uint256) {
        if (to > endBlock) to = endBlock;
        if (from >= to) return 0;
        return to - from;
    }
}
