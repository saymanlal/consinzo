// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @title MultiPoolFarm
/// @notice A MasterChef-style yield farm: several staking pools share one stream of
///         reward tokens, split by each pool's allocation points.
contract MultiPoolFarm {
    struct PoolInfo {
        address lpToken; // token users stake in this pool
        uint256 allocPoint; // this pool's weight in the reward split
        uint256 lastRewardBlock; // last block the pool was brought up to date
        uint256 accRewardPerShare; // rewards earned per staked token so far, times PRECISION
        uint256 totalStaked; // tokens staked in this pool
    }

    struct UserInfo {
        uint256 amount; // tokens the user has staked
        uint256 rewardDebt; // rewards the user is NOT entitled to (already paid or before joining)
    }

    error NotOwner();
    error ZeroAddress();
    error ZeroAmount();
    error InvalidPool();
    error DuplicatePool();
    error InsufficientStake();
    error TransferFailed();

    event PoolAdded(uint256 indexed pid, address indexed lpToken, uint256 allocPoint);
    event AllocPointSet(uint256 indexed pid, uint256 allocPoint);
    event Deposit(address indexed user, uint256 indexed pid, uint256 amount);
    event Withdraw(address indexed user, uint256 indexed pid, uint256 amount);
    event Harvest(address indexed user, uint256 indexed pid, uint256 reward);
    event EmergencyWithdraw(address indexed user, uint256 indexed pid, uint256 amount);

    uint256 public constant PRECISION = 1e12;

    address public immutable owner;
    address public immutable rewardToken;
    uint256 public immutable rewardPerBlock;
    uint256 public totalAllocPoint;

    PoolInfo[] internal pools;
    mapping(address => bool) public poolExists;
    mapping(uint256 => mapping(address => UserInfo)) internal users;

    constructor(address rewardToken_, uint256 rewardPerBlock_) {
        if (rewardToken_ == address(0)) revert ZeroAddress();
        owner = msg.sender;
        rewardToken = rewardToken_;
        rewardPerBlock = rewardPerBlock_;
    }

    function poolCount() external view returns (uint256) {
        return pools.length;
    }

    function getPool(uint256 pid) external view returns (PoolInfo memory) {
        if (pid >= pools.length) revert InvalidPool();
        return pools[pid];
    }

    function getUser(uint256 pid, address account) external view returns (UserInfo memory) {
        return users[pid][account];
    }

    /// Owner only. Adds a staking pool for `lpToken` with weight `allocPoint`.
    function addPool(uint256 allocPoint, address lpToken) external returns (uint256 pid) {
        // TODO:
        // 1. Only the owner (NotOwner). lpToken must not be address(0) (ZeroAddress)
        //    and must not already have a pool (DuplicatePool).
        // 2. Bring every existing pool up to date (updateAllPools) BEFORE changing
        //    totalAllocPoint, so past blocks are paid with the old weights.
        // 3. Push the new pool (lastRewardBlock = block.number), mark poolExists,
        //    add allocPoint to totalAllocPoint, emit PoolAdded and return the pool id.
        revert("NOT_IMPLEMENTED");
    }

    /// Owner only. Changes the weight of pool `pid`.
    function setAllocPoint(uint256 pid, uint256 allocPoint) external {
        // TODO: Only the owner, pid must exist (InvalidPool). Call updateAllPools first,
        // then adjust totalAllocPoint and the pool's allocPoint. Emit AllocPointSet.
        revert("NOT_IMPLEMENTED");
    }

    /// Brings one pool up to date: adds the rewards of the blocks since lastRewardBlock
    /// to accRewardPerShare.
    function updatePool(uint256 pid) public {
        // TODO:
        // 1. pid must exist (InvalidPool). Nothing to do if block.number <= lastRewardBlock.
        // 2. If nobody is staked (or totalAllocPoint is 0) only move lastRewardBlock forward.
        // 3. Otherwise:
        //      reward = blocks * rewardPerBlock * pool.allocPoint / totalAllocPoint
        //      accRewardPerShare += reward * PRECISION / totalStaked
        //    and set lastRewardBlock = block.number.
        revert("NOT_IMPLEMENTED");
    }

    function updateAllPools() public {
        // TODO: call updatePool for every pool id.
        revert("NOT_IMPLEMENTED");
    }

    /// Reward tokens `account` could harvest from pool `pid` right now.
    function pendingReward(uint256 pid, address account) external view returns (uint256) {
        // TODO: same maths as updatePool, but on a local copy of accRewardPerShare
        // (a view function cannot write). Then:
        //   user.amount * accRewardPerShare / PRECISION - user.rewardDebt
        revert("NOT_IMPLEMENTED");
    }

    /// Stake `amount` LP tokens in pool `pid`. Pays out any pending reward first.
    function deposit(uint256 pid, uint256 amount) external {
        // TODO:
        // 1. amount must be > 0 (ZeroAmount). updatePool(pid).
        // 2. Pay the caller's pending reward (if any) and emit Harvest.
        // 3. Pull the LP tokens with _safeTransferFrom, increase user.amount and totalStaked.
        // 4. Set user.rewardDebt = user.amount * accRewardPerShare / PRECISION. Emit Deposit.
        revert("NOT_IMPLEMENTED");
    }

    /// Unstake `amount` LP tokens from pool `pid`. Pays out any pending reward first.
    function withdraw(uint256 pid, uint256 amount) external {
        // TODO: amount > 0 (ZeroAmount), updatePool, amount <= user.amount (InsufficientStake),
        // pay pending reward, reduce user.amount and totalStaked, reset rewardDebt,
        // send the LP tokens back. Emit Withdraw.
        revert("NOT_IMPLEMENTED");
    }

    /// Collect the pending reward of pool `pid` without touching the stake.
    function harvest(uint256 pid) external returns (uint256 reward) {
        // TODO: updatePool, pay the pending reward, reset rewardDebt, emit Harvest, return it.
        revert("NOT_IMPLEMENTED");
    }

    /// Take the whole stake back and give up all pending rewards. Must not send any
    /// reward tokens, so users can always get out even if the farm ran out of rewards.
    function emergencyWithdraw(uint256 pid) external {
        // TODO: updatePool(pid) first (it also rejects an unknown pid), so the stakers who
        // stay are paid for past blocks at the old total stake. Then zero the user's amount
        // and rewardDebt, reduce totalStaked and send the LP tokens back.
        // Do NOT pay rewards. Emit EmergencyWithdraw.
        revert("NOT_IMPLEMENTED");
    }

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
