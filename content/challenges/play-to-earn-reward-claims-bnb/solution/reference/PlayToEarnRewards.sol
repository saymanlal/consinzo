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

    function setReporter(address reporter, bool allowed) external {
        if (msg.sender != owner) revert NotOwner();
        if (reporter == address(0)) revert ZeroAddress();
        isReporter[reporter] = allowed;
        emit ReporterSet(reporter, allowed);
    }

    function setBanned(address player, bool banned) external {
        if (msg.sender != owner) revert NotOwner();
        isBanned[player] = banned;
        emit BannedSet(player, banned);
    }

    function reportScore(address player, bytes32 matchId, uint256 points) external {
        if (!isReporter[msg.sender]) revert NotReporter();
        if (player == address(0)) revert ZeroAddress();
        if (points == 0) revert ZeroPoints();
        if (scoreReported[matchId][player]) revert MatchAlreadyReported();

        scoreReported[matchId][player] = true;
        pendingPoints[player] += points;
        emit ScoreReported(player, matchId, points);
    }

    function claimablePoints(address player) public view returns (uint256) {
        if (isBanned[player]) return 0;
        uint256 used = pointsClaimedOnDay[player][currentDay()];
        uint256 left = dailyPointCap > used ? dailyPointCap - used : 0;
        uint256 pending = pendingPoints[player];
        return pending < left ? pending : left;
    }

    function claim() external returns (uint256 reward) {
        if (isBanned[msg.sender]) revert PlayerBanned();
        if (pendingPoints[msg.sender] == 0) revert NothingToClaim();

        uint256 points = claimablePoints(msg.sender);
        if (points == 0) revert DailyCapReached();

        reward = points * rewardPerPoint;
        pendingPoints[msg.sender] -= points;
        pointsClaimedOnDay[msg.sender][currentDay()] += points;
        totalRewardsPaid += reward;

        emit Claimed(msg.sender, points, reward);
        _safeTransfer(rewardToken, msg.sender, reward);
    }

    function _safeTransfer(address token, address to, uint256 amount) private {
        (bool ok, bytes memory data) = token.call(abi.encodeWithSelector(IBEP20.transfer.selector, to, amount));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
