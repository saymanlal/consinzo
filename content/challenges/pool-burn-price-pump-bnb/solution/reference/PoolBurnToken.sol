// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IPair {
    /// Makes the pool re-read its token balances and use them as its reserves.
    function sync() external;
}

/// @title PoolBurnToken
/// @notice BEP-20 token with a "deflation" feature: tokens sitting in the DEX pool can be
///         burned, which makes the remaining tokens scarcer.
contract PoolBurnToken {
    error NotOwner();
    error ZeroAddress();
    error ZeroAmount();
    error PairAlreadySet();
    error PairNotSet();
    error InsufficientBalance();
    error InsufficientAllowance();
    error BurnTooLarge();
    error BurnCooldown();

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event PairSet(address indexed pair);
    event PoolBurn(uint256 amount, uint256 nextBurnTime);

    /// A single burn may remove at most 1% (100 basis points) of the pool's token balance.
    uint256 public constant MAX_BURN_BPS = 100;
    uint256 public constant BPS_DENOMINATOR = 10_000;
    /// Minimum waiting time between two burns.
    uint256 public constant BURN_COOLDOWN = 1 days;

    string public constant name = "Pool Burn Token";
    string public constant symbol = "PBT";
    uint8 public constant decimals = 18;

    address public immutable owner;
    address public pair;
    uint256 public totalSupply;
    /// Earliest timestamp at which the next pool burn is allowed (0 = no burn yet).
    uint256 public nextBurnTime;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    constructor(uint256 initialSupply) {
        owner = msg.sender;
        totalSupply = initialSupply;
        balanceOf[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);
    }

    /// Owner only, once: tells the token which DEX pool it trades in.
    function setPair(address pair_) external {
        if (msg.sender != owner) revert NotOwner();
        if (pair_ == address(0)) revert ZeroAddress();
        if (pair != address(0)) revert PairAlreadySet();
        pair = pair_;
        emit PairSet(pair_);
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed < amount) revert InsufficientAllowance();
        if (allowed != type(uint256).max) allowance[from][msg.sender] = allowed - amount;
        _transfer(from, to, amount);
        return true;
    }

    /// Largest amount a pool burn may remove right now (1% of the pool's token balance).
    function maxPoolBurn() public view returns (uint256) {
        return (balanceOf[pair] * MAX_BURN_BPS) / BPS_DENOMINATOR;
    }

    /// Burns `amount` tokens straight out of the DEX pool and updates the pool's reserves.
    /// Owner only, at most maxPoolBurn() per call, at most one burn per BURN_COOLDOWN.
    function burnPoolTokens(uint256 amount) external {
        if (msg.sender != owner) revert NotOwner();
        if (pair == address(0)) revert PairNotSet();
        if (amount == 0) revert ZeroAmount();
        if (block.timestamp < nextBurnTime) revert BurnCooldown();
        if (amount > maxPoolBurn()) revert BurnTooLarge();

        nextBurnTime = block.timestamp + BURN_COOLDOWN;
        balanceOf[pair] -= amount;
        totalSupply -= amount;
        emit Transfer(pair, address(0), amount);
        emit PoolBurn(amount, nextBurnTime);

        IPair(pair).sync();
    }

    function _transfer(address from, address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        uint256 balance = balanceOf[from];
        if (balance < amount) revert InsufficientBalance();
        unchecked {
            balanceOf[from] = balance - amount;
        }
        balanceOf[to] += amount;
        emit Transfer(from, to, amount);
    }
}
