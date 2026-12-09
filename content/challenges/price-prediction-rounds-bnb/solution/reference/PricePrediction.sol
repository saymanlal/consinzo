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
        Round storage r = rounds[epoch];
        if (r.startTimestamp == 0) revert RoundNotStarted();
        if (block.timestamp >= r.lockTimestamp) revert RoundLocked();
        if (msg.value == 0 || msg.value < minBet) revert BetTooSmall();
        BetInfo storage b = ledger[epoch][msg.sender];
        if (b.amount != 0) revert AlreadyBet();

        b.position = position;
        b.amount = msg.value;
        if (position == Position.Bull) {
            r.bullAmount += msg.value;
        } else {
            r.bearAmount += msg.value;
        }
        emit BetPlaced(epoch, msg.sender, position, msg.value);
    }

    function closeRound(uint256 epoch, int256 closePrice) external onlyOperator {
        Round storage r = rounds[epoch];
        if (r.startTimestamp == 0) revert RoundNotStarted();
        if (r.closed) revert RoundAlreadyClosed();
        if (block.timestamp < r.lockTimestamp) revert TooEarly();
        if (block.timestamp > r.lockTimestamp + BUFFER) revert BufferPassed();

        r.closed = true;
        r.closePrice = closePrice;

        uint256 total = r.bullAmount + r.bearAmount;
        if (closePrice == r.lockPrice) {
            // Tie: no winners, no fee. Every bettor reclaims their stake.
            emit RoundClosed(epoch, closePrice);
            return;
        }

        uint256 base = closePrice > r.lockPrice ? r.bullAmount : r.bearAmount;
        if (base == 0) {
            // Nobody picked the winning side: the whole pool goes to the treasury.
            treasuryAmount += total;
        } else {
            uint256 fee = (total * treasuryFeeBps) / 10_000;
            r.rewardBaseAmount = base;
            r.rewardAmount = total - fee;
            treasuryAmount += fee;
        }
        emit RoundClosed(epoch, closePrice);
    }

    function claim(uint256 epoch) external {
        Round storage r = rounds[epoch];
        BetInfo storage b = ledger[epoch][msg.sender];
        if (b.amount == 0) revert NoBet();
        if (b.claimed) revert AlreadyClaimed();

        uint256 payout;
        if (r.closed) {
            if (r.closePrice == r.lockPrice) {
                payout = b.amount;
            } else {
                Position winner = r.closePrice > r.lockPrice ? Position.Bull : Position.Bear;
                if (b.position != winner) revert NotWinner();
                payout = (b.amount * r.rewardAmount) / r.rewardBaseAmount;
            }
        } else {
            if (block.timestamp <= r.lockTimestamp + BUFFER) revert NotClaimable();
            payout = b.amount;
        }

        b.claimed = true;
        (bool ok, ) = payable(msg.sender).call{value: payout}("");
        if (!ok) revert TransferFailed();
        emit Claimed(epoch, msg.sender, payout);
    }

    function claimTreasury() external onlyOwner {
        uint256 amount = treasuryAmount;
        treasuryAmount = 0;
        (bool ok, ) = payable(owner).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit TreasuryClaimed(amount);
    }
}
