// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

/// @title OverflowSale
/// @notice Launchpad sale using the overflow method: everyone may commit as much BNB as they
///         like. If more than the target is committed, tokens are shared in proportion to
///         each commitment and the unused BNB is refunded.
contract OverflowSale {
    error NotOwner();
    error InvalidConfig();
    error SaleNotStarted();
    error SaleEnded();
    error SaleNotEnded();
    error ZeroAmount();
    error NothingToClaim();
    error AlreadyClaimed();
    error AlreadyWithdrawn();
    error TransferFailed();

    event Deposited(address indexed user, uint256 amount);
    event Claimed(address indexed user, uint256 tokens, uint256 refund);
    event RaisedWithdrawn(uint256 bnbAmount, uint256 unsoldTokens);

    IBEP20 public immutable saleToken;
    address public immutable owner;
    /// @notice BNB the project wants to raise, in wei.
    uint256 public immutable raiseTarget;
    /// @notice Tokens sold when the target is reached or exceeded.
    uint256 public immutable tokensForSale;
    uint256 public immutable startTime;
    uint256 public immutable endTime;

    uint256 public totalCommitted;
    mapping(address => uint256) public committed;
    mapping(address => bool) public claimed;
    bool public raisedWithdrawn;

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(
        IBEP20 saleToken_,
        uint256 raiseTarget_,
        uint256 tokensForSale_,
        uint256 startTime_,
        uint256 endTime_
    ) {
        if (address(saleToken_) == address(0) || raiseTarget_ == 0 || tokensForSale_ == 0) {
            revert InvalidConfig();
        }
        if (startTime_ >= endTime_) revert InvalidConfig();
        saleToken = saleToken_;
        owner = msg.sender;
        raiseTarget = raiseTarget_;
        tokensForSale = tokensForSale_;
        startTime = startTime_;
        endTime = endTime_;
    }

    /// @notice Commit BNB to the sale. Allowed from startTime until just before endTime.
    function deposit() external payable {
        if (block.timestamp < startTime) revert SaleNotStarted();
        if (block.timestamp >= endTime) revert SaleEnded();
        if (msg.value == 0) revert ZeroAmount();
        committed[msg.sender] += msg.value;
        totalCommitted += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    /// @notice Tokens and BNB refund `user` gets for their commitment, with the current totals.
    function allocationOf(address user) public view returns (uint256 tokens, uint256 refund) {
        uint256 amount = committed[user];
        uint256 total = totalCommitted;
        if (total <= raiseTarget) {
            tokens = (amount * tokensForSale) / raiseTarget;
        } else {
            tokens = (amount * tokensForSale) / total;
            refund = (amount * (total - raiseTarget)) / total;
        }
    }

    /// @notice After the sale: receive your tokens and, if the sale overflowed, your refund.
    function claim() external {
        if (block.timestamp < endTime) revert SaleNotEnded();
        if (committed[msg.sender] == 0) revert NothingToClaim();
        if (claimed[msg.sender]) revert AlreadyClaimed();
        claimed[msg.sender] = true;

        (uint256 tokens, uint256 refund) = allocationOf(msg.sender);
        if (tokens > 0) {
            if (!saleToken.transfer(msg.sender, tokens)) revert TransferFailed();
        }
        if (refund > 0) {
            (bool ok, ) = msg.sender.call{value: refund}("");
            if (!ok) revert TransferFailed();
        }
        emit Claimed(msg.sender, tokens, refund);
    }

    /// @notice After the sale: the owner collects the raised BNB and any unsold tokens.
    function withdrawRaised() external onlyOwner {
        if (block.timestamp < endTime) revert SaleNotEnded();
        if (raisedWithdrawn) revert AlreadyWithdrawn();
        raisedWithdrawn = true;

        uint256 total = totalCommitted;
        uint256 bnbAmount = total < raiseTarget ? total : raiseTarget;
        uint256 unsoldTokens = tokensForSale - (bnbAmount * tokensForSale) / raiseTarget;

        if (unsoldTokens > 0) {
            if (!saleToken.transfer(owner, unsoldTokens)) revert TransferFailed();
        }
        if (bnbAmount > 0) {
            (bool ok, ) = owner.call{value: bnbAmount}("");
            if (!ok) revert TransferFailed();
        }
        emit RaisedWithdrawn(bnbAmount, unsoldTokens);
    }
}
