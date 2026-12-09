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
        // TODO 1: Start from accRewardPerShare. If blocks have passed since lastRewardBlock
        //         and totalStaked is not zero, add the rewards of those blocks the same way
        //         updatePool() does, but WITHOUT writing to storage.
        // TODO 2: Return user.amount * acc / PRECISION - user.rewardDebt.
        account;
        return 0;
    }

    /// @notice Brings accRewardPerShare up to the current block. Anyone may call it.
    function updatePool() public {
        // TODO 3: Do nothing if block.number <= lastRewardBlock.
        // TODO 4: If totalStaked is zero, only move lastRewardBlock to block.number.
        // TODO 5: Otherwise reward = _getMultiplier(lastRewardBlock, block.number) * rewardPerBlock,
        //         accRewardPerShare += reward * PRECISION / totalStaked,
        //         then move lastRewardBlock to block.number.
    }

    /// @notice Stake `amount` tokens. Pays out pending rewards first. `deposit(0)` only harvests.
    function deposit(uint256 amount) external {
        // TODO 6: updatePool(), then pay the caller's pending rewards with _harvest(user).
        // TODO 7: If amount > 0, add it to user.amount and totalStaked and pull the tokens
        //         in with stakedToken.transferFrom (revert TransferFailed() on false).
        // TODO 8: Set user.rewardDebt = user.amount * accRewardPerShare / PRECISION
        //         and emit Deposit(msg.sender, amount).
        amount;
    }

    /// @notice Unstake `amount` tokens. Pays out pending rewards first.
    function withdraw(uint256 amount) external {
        // TODO 9: Revert with InsufficientStake() if amount is more than the caller staked.
        // TODO 10: updatePool(), then pay pending rewards with _harvest(user).
        // TODO 11: If amount > 0, subtract it from user.amount and totalStaked and send the
        //          tokens back with stakedToken.transfer (revert TransferFailed() on false).
        // TODO 12: Reset user.rewardDebt like in deposit and emit Withdraw(msg.sender, amount).
        amount;
    }

    /// @notice Take the whole stake back and give up all pending rewards.
    ///         Does not touch the reward maths, so it works even if rewards are broken.
    function emergencyWithdraw() external {
        // TODO 13: Revert with NothingStaked() if the caller has no stake.
        // TODO 14: Zero the caller's amount and rewardDebt, lower totalStaked, send the whole
        //          stake back and emit EmergencyWithdraw. Do NOT pay rewards; there is no
        //          need to call updatePool() either.
    }

    /// @dev Pays the caller's pending rewards. Call it after updatePool().
    function _harvest(UserInfo storage user) internal {
        // TODO 15: Nothing to do if user.amount is zero.
        // TODO 16: pending = user.amount * accRewardPerShare / PRECISION - user.rewardDebt.
        //          If it is above zero, send it with rewardToken.transfer
        //          (revert TransferFailed() on false) and emit Harvest(msg.sender, pending).
        user;
    }

    /// @dev Number of reward-paying blocks in (from, to], never counting blocks after endBlock.
    function _getMultiplier(uint256 from, uint256 to) internal view returns (uint256) {
        // TODO 17: Count the blocks in (from, to] but never past endBlock.
        //          Return 0 when from is already at or past the capped `to`.
        from;
        to;
        return 0;
    }
}
