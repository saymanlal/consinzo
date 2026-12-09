// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title PricePrediction
/// @notice Round-based up-or-down game. Players bet BNB on whether the close price will be
///         above (Bull) or below (Bear) the lock price. Winners share the pool after a fee.
contract PricePrediction {
    enum Position {
        None,
        Bull,
        Bear
    }

    struct Round {
        uint256 startTimestamp;
        uint256 lockTimestamp;
        int256 lockPrice;
        int256 closePrice;
        uint256 bullAmount;
        uint256 bearAmount;
        uint256 rewardBaseAmount; // total staked on the winning side
        uint256 rewardAmount; // pool left for winners after the treasury fee
        bool closed;
    }

    struct BetInfo {
        Position position;
        uint256 amount;
        bool claimed;
    }

    error NotOperator();
    error NotOwner();
    error ZeroAddress();
    error ZeroInterval();
    error FeeTooHigh();
    error RoundNotStarted();
    error RoundLocked();
    error BetTooSmall();
    error AlreadyBet();
    error RoundAlreadyClosed();
    error TooEarly();
    error BufferPassed();
    error NoBet();
    error AlreadyClaimed();
    error NotWinner();
    error NotClaimable();
    error TransferFailed();

    uint256 public constant BUFFER = 1 hours;
    uint256 public constant MAX_TREASURY_FEE_BPS = 1_000; // 10%

    address public immutable owner;
    address public immutable operator;
    uint256 public immutable intervalSeconds;
    uint256 public immutable minBet;
    uint256 public immutable treasuryFeeBps;

    uint256 public currentEpoch;
    uint256 public treasuryAmount;

    mapping(uint256 => Round) public rounds;
    mapping(uint256 => mapping(address => BetInfo)) public ledger;

    event RoundStarted(uint256 indexed epoch, int256 lockPrice, uint256 lockTimestamp);
    event RoundClosed(uint256 indexed epoch, int256 closePrice);
    event BetPlaced(uint256 indexed epoch, address indexed player, Position position, uint256 amount);
    event Claimed(uint256 indexed epoch, address indexed player, uint256 amount);
    event TreasuryClaimed(uint256 amount);

    modifier onlyOperator() {
        if (msg.sender != operator) revert NotOperator();
        _;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address operator_, uint256 intervalSeconds_, uint256 minBet_, uint256 treasuryFeeBps_) {
        if (operator_ == address(0)) revert ZeroAddress();
        if (intervalSeconds_ == 0) revert ZeroInterval();
        if (treasuryFeeBps_ > MAX_TREASURY_FEE_BPS) revert FeeTooHigh();
        owner = msg.sender;
        operator = operator_;
        intervalSeconds = intervalSeconds_;
        minBet = minBet_;
        treasuryFeeBps = treasuryFeeBps_;
    }

    function startRound(int256 lockPrice) external onlyOperator returns (uint256 epoch) {
        epoch = ++currentEpoch;
        Round storage r = rounds[epoch];
        r.startTimestamp = block.timestamp;
        r.lockTimestamp = block.timestamp + intervalSeconds;
        r.lockPrice = lockPrice;
        emit RoundStarted(epoch, lockPrice, r.lockTimestamp);
    }

    function betBull(uint256 epoch) external payable {
        _bet(epoch, Position.Bull);
    }

    function betBear(uint256 epoch) external payable {
        _bet(epoch, Position.Bear);
    }

    function _bet(uint256 epoch, Position position) internal {
        // TODO 1: Load the round. Revert with RoundNotStarted() if it was never started,
        //         RoundLocked() if block.timestamp >= lockTimestamp, and BetTooSmall()
        //         if msg.value is zero or below minBet.
        // TODO 2: Load the caller's BetInfo. Revert with AlreadyBet() if it already has an amount.
        // TODO 3: Store the position and amount, add msg.value to bullAmount or bearAmount,
        //         and emit BetPlaced(epoch, msg.sender, position, msg.value).
        epoch;
        position;
    }

    function closeRound(uint256 epoch, int256 closePrice) external onlyOperator {
        // TODO 4: Revert with RoundNotStarted(), RoundAlreadyClosed(), TooEarly() (before
        //         lockTimestamp) or BufferPassed() (after lockTimestamp + BUFFER).
        // TODO 5: Mark the round closed and store closePrice.
        // TODO 6: Tie (closePrice == lockPrice): no fee and no winners, just emit RoundClosed.
        // TODO 7: Otherwise find the winning side's total (bullAmount if the price went up,
        //         bearAmount if it went down).
        //         - Nobody on the winning side: the whole pool goes to treasuryAmount.
        //         - Else: fee = total * treasuryFeeBps / 10_000, rewardBaseAmount = winning
        //           total, rewardAmount = total - fee, treasuryAmount += fee.
        // TODO 8: Emit RoundClosed(epoch, closePrice).
        epoch;
        closePrice;
    }

    function claim(uint256 epoch) external {
        // TODO 9: Revert with NoBet() if the caller has no bet in this round and
        //         AlreadyClaimed() if it was already paid.
        // TODO 10: Work out the payout:
        //          - closed and tied: the caller's own stake;
        //          - closed with a winner: revert NotWinner() for the losing side, else
        //            stake * rewardAmount / rewardBaseAmount;
        //          - not closed: revert NotClaimable() unless block.timestamp is past
        //            lockTimestamp + BUFFER, then refund the caller's own stake.
        // TODO 11: Mark the bet claimed BEFORE sending BNB, send it with a low-level call,
        //          revert TransferFailed() if the call fails, and emit Claimed.
        epoch;
    }

    function claimTreasury() external onlyOwner {
        uint256 amount = treasuryAmount;
        treasuryAmount = 0;
        (bool ok, ) = payable(owner).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit TreasuryClaimed(amount);
    }
}
