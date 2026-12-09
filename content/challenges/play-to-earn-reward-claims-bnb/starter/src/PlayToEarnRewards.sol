// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
}

/// @title PlayToEarnRewards
/// @notice The game server reports points that players earned in matches. Players turn
///         their points into BEP-20 reward tokens, limited by a daily cap per player.
contract PlayToEarnRewards {
    error NotOwner();
    error NotReporter();
    error ZeroAddress();
    error ZeroPoints();
    error MatchAlreadyReported();
    error PlayerBanned();
    error NothingToClaim();
    error DailyCapReached();
    error TransferFailed();

    event ReporterSet(address indexed reporter, bool allowed);
    event BannedSet(address indexed player, bool banned);
    event ScoreReported(address indexed player, bytes32 indexed matchId, uint256 points);
    event Claimed(address indexed player, uint256 points, uint256 reward);

    address public immutable owner;
    address public immutable rewardToken;
    /// Reward tokens (smallest unit) paid for one point.
    uint256 public immutable rewardPerPoint;
    /// Most points one player can turn into tokens per day.
    uint256 public immutable dailyPointCap;

    mapping(address => bool) public isReporter;
    mapping(address => bool) public isBanned;
    /// Points earned and not yet claimed.
    mapping(address => uint256) public pendingPoints;
    /// matchId => player => already reported?
    mapping(bytes32 => mapping(address => bool)) public scoreReported;
    /// player => day number => points claimed on that day.
    mapping(address => mapping(uint256 => uint256)) public pointsClaimedOnDay;
    /// All reward tokens paid out so far.
    uint256 public totalRewardsPaid;

    constructor(address rewardToken_, uint256 rewardPerPoint_, uint256 dailyPointCap_) {
        if (rewardToken_ == address(0)) revert ZeroAddress();
        owner = msg.sender;
        rewardToken = rewardToken_;
        rewardPerPoint = rewardPerPoint_;
        dailyPointCap = dailyPointCap_;
    }

    /// Day number of the current block. A new day starts every 86,400 seconds.
    function currentDay() public view returns (uint256) {
        return block.timestamp / 1 days;
    }

    /// Owner only. Allows or removes a game server that may report scores.
    function setReporter(address reporter, bool allowed) external {
        // TODO: only the owner (NotOwner), reporter != address(0) (ZeroAddress),
        // store the flag in isReporter and emit ReporterSet.
        revert("NOT_IMPLEMENTED");
    }

    /// Owner only. Bans or unbans a player (for example a cheater).
    function setBanned(address player, bool banned) external {
        // TODO: only the owner (NotOwner), store the flag in isBanned and emit BannedSet.
        revert("NOT_IMPLEMENTED");
    }

    /// Reporter only. Credits `points` to `player` for the match `matchId`.
    function reportScore(address player, bytes32 matchId, uint256 points) external {
        // TODO:
        // 1. Caller must be a reporter (NotReporter).
        // 2. player != address(0) (ZeroAddress), points > 0 (ZeroPoints).
        // 3. The same (matchId, player) pair can be reported only once (MatchAlreadyReported).
        // 4. Mark it reported, add the points to pendingPoints[player], emit ScoreReported.
        revert("NOT_IMPLEMENTED");
    }

    /// Points `player` could claim right now: pending points, limited by what is left of
    /// today's cap. Returns 0 for a banned player.
    function claimablePoints(address player) public view returns (uint256) {
        // TODO:
        //   left today = dailyPointCap - pointsClaimedOnDay[player][currentDay()]
        //   result     = the smaller of pendingPoints[player] and "left today"
        revert("NOT_IMPLEMENTED");
    }

    /// Turns as many of the caller's pending points as today's cap allows into reward tokens.
    function claim() external returns (uint256 reward) {
        // TODO:
        // 1. Banned caller -> PlayerBanned. No pending points -> NothingToClaim.
        // 2. If today's cap is already used up -> DailyCapReached.
        // 3. points = claimablePoints(msg.sender); reward = points * rewardPerPoint.
        // 4. Update pendingPoints, pointsClaimedOnDay and totalRewardsPaid BEFORE
        //    sending the tokens with _safeTransfer. Emit Claimed and return the reward.
        revert("NOT_IMPLEMENTED");
    }

    function _safeTransfer(address token, address to, uint256 amount) private {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IBEP20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
