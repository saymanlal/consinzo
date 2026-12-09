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
        // TODO: revert with SaleNotStarted() before startTime
        // TODO: revert with SaleEnded() at or after endTime
        // TODO: revert with ZeroAmount() if no BNB was sent
        // TODO: add msg.value to committed[msg.sender] and to totalCommitted
        // TODO: emit Deposited(msg.sender, msg.value)
    }

    /// @notice Tokens and BNB refund `user` gets for their commitment, with the current totals.
    function allocationOf(address user) public view returns (uint256 tokens, uint256 refund) {
        // TODO: if totalCommitted <= raiseTarget (no overflow):
        //         tokens = committed[user] * tokensForSale / raiseTarget, refund = 0
        // TODO: otherwise (overflow):
        //         tokens = committed[user] * tokensForSale / totalCommitted
        //         refund = committed[user] * (totalCommitted - raiseTarget) / totalCommitted
        user;
        return (0, 0);
    }

    /// @notice After the sale: receive your tokens and, if the sale overflowed, your refund.
    function claim() external {
        // TODO: revert with SaleNotEnded() before endTime
        // TODO: revert with NothingToClaim() if the caller committed nothing
        // TODO: revert with AlreadyClaimed() if the caller claimed before
        // TODO: mark the caller as claimed BEFORE sending anything
        // TODO: send the tokens (saleToken.transfer) and the BNB refund from allocationOf
        //       revert with TransferFailed() if either transfer fails
        // TODO: emit Claimed(msg.sender, tokens, refund)
    }

    /// @notice After the sale: the owner collects the raised BNB and any unsold tokens.
    function withdrawRaised() external onlyOwner {
        // TODO: revert with SaleNotEnded() before endTime
        // TODO: revert with AlreadyWithdrawn() on a second call, and set raisedWithdrawn
        // TODO: bnbAmount = the smaller of totalCommitted and raiseTarget
        // TODO: unsoldTokens = tokensForSale - bnbAmount * tokensForSale / raiseTarget
        // TODO: send unsoldTokens and bnbAmount to the owner, TransferFailed() on failure
        // TODO: emit RaisedWithdrawn(bnbAmount, unsoldTokens)
    }
}
