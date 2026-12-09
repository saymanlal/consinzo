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

    function addPool(uint256 allocPoint, address lpToken) external returns (uint256 pid) {
        if (msg.sender != owner) revert NotOwner();
        if (lpToken == address(0)) revert ZeroAddress();
        if (poolExists[lpToken]) revert DuplicatePool();

        updateAllPools();

        pid = pools.length;
        pools.push(
            PoolInfo({
                lpToken: lpToken,
                allocPoint: allocPoint,
                lastRewardBlock: block.number,
                accRewardPerShare: 0,
                totalStaked: 0
            })
        );
        poolExists[lpToken] = true;
        totalAllocPoint += allocPoint;
        emit PoolAdded(pid, lpToken, allocPoint);
    }

    function setAllocPoint(uint256 pid, uint256 allocPoint) external {
        if (msg.sender != owner) revert NotOwner();
        if (pid >= pools.length) revert InvalidPool();

        updateAllPools();

        totalAllocPoint = totalAllocPoint - pools[pid].allocPoint + allocPoint;
        pools[pid].allocPoint = allocPoint;
        emit AllocPointSet(pid, allocPoint);
    }

    function updatePool(uint256 pid) public {
        if (pid >= pools.length) revert InvalidPool();
        PoolInfo storage pool = pools[pid];
        if (block.number <= pool.lastRewardBlock) return;

        pool.accRewardPerShare = _currentAccRewardPerShare(pool);
        pool.lastRewardBlock = block.number;
    }

    function updateAllPools() public {
        uint256 length = pools.length;
        for (uint256 pid = 0; pid < length; pid++) {
            updatePool(pid);
        }
    }

    function pendingReward(uint256 pid, address account) external view returns (uint256) {
        if (pid >= pools.length) revert InvalidPool();
        UserInfo storage user = users[pid][account];
        return (user.amount * _currentAccRewardPerShare(pools[pid])) / PRECISION - user.rewardDebt;
    }

    function deposit(uint256 pid, uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        updatePool(pid);
        PoolInfo storage pool = pools[pid];
        UserInfo storage user = users[pid][msg.sender];

        uint256 pending = (user.amount * pool.accRewardPerShare) / PRECISION - user.rewardDebt;

        user.amount += amount;
        pool.totalStaked += amount;
        user.rewardDebt = (user.amount * pool.accRewardPerShare) / PRECISION;

        _safeTransferFrom(pool.lpToken, msg.sender, address(this), amount);
        _payReward(pid, pending);
        emit Deposit(msg.sender, pid, amount);
    }

    function withdraw(uint256 pid, uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        updatePool(pid);
        PoolInfo storage pool = pools[pid];
        UserInfo storage user = users[pid][msg.sender];
        if (amount > user.amount) revert InsufficientStake();

        uint256 pending = (user.amount * pool.accRewardPerShare) / PRECISION - user.rewardDebt;

        user.amount -= amount;
        pool.totalStaked -= amount;
        user.rewardDebt = (user.amount * pool.accRewardPerShare) / PRECISION;

        _payReward(pid, pending);
        _safeTransfer(pool.lpToken, msg.sender, amount);
        emit Withdraw(msg.sender, pid, amount);
    }

    function harvest(uint256 pid) external returns (uint256 reward) {
        updatePool(pid);
        PoolInfo storage pool = pools[pid];
        UserInfo storage user = users[pid][msg.sender];

        uint256 accumulated = (user.amount * pool.accRewardPerShare) / PRECISION;
        reward = accumulated - user.rewardDebt;
        user.rewardDebt = accumulated;

        _payReward(pid, reward);
    }

    function emergencyWithdraw(uint256 pid) external {
        // Settle the pool first (this also rejects an unknown pid) so the stakers who
        // remain are paid for past blocks at the old total stake.
        updatePool(pid);
        PoolInfo storage pool = pools[pid];
        UserInfo storage user = users[pid][msg.sender];

        uint256 amount = user.amount;
        user.amount = 0;
        user.rewardDebt = 0;
        pool.totalStaked -= amount;

        _safeTransfer(pool.lpToken, msg.sender, amount);
        emit EmergencyWithdraw(msg.sender, pid, amount);
    }

    /// accRewardPerShare as it would be if the pool were updated in this block.
    function _currentAccRewardPerShare(PoolInfo storage pool) private view returns (uint256 acc) {
        acc = pool.accRewardPerShare;
        if (block.number > pool.lastRewardBlock && pool.totalStaked != 0 && totalAllocPoint != 0) {
            uint256 blocks = block.number - pool.lastRewardBlock;
            uint256 reward = (blocks * rewardPerBlock * pool.allocPoint) / totalAllocPoint;
            acc += (reward * PRECISION) / pool.totalStaked;
        }
    }

    function _payReward(uint256 pid, uint256 reward) private {
        if (reward == 0) return;
        _safeTransfer(rewardToken, msg.sender, reward);
        emit Harvest(msg.sender, pid, reward);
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
