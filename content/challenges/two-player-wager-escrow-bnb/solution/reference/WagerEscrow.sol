// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title WagerEscrow
/// @notice Holds equal BNB stakes from two players until a referee names the winner.
contract WagerEscrow {
    uint256 public constant TIMEOUT = 1 days;

    enum Status {
        None,
        Open,
        Joined,
        Settled,
        Cancelled,
        Refunded
    }

    struct Match {
        address creator;
        address opponent;
        address referee;
        uint256 stake;
        uint256 joinedAt;
        Status status;
    }

    error ZeroStake();
    error InvalidAddress();
    error WrongStatus();
    error NotOpponent();
    error WrongStake();
    error NotReferee();
    error NotPlayer();
    error NotCreator();
    error TooEarly();
    error TransferFailed();

    event MatchCreated(uint256 indexed id, address indexed creator, address indexed opponent, address referee, uint256 stake);
    event MatchJoined(uint256 indexed id, uint256 joinedAt);
    event MatchSettled(uint256 indexed id, address indexed winner, uint256 payout);
    event MatchCancelled(uint256 indexed id);
    event MatchRefunded(uint256 indexed id);

    uint256 public matchCount;
    mapping(uint256 => Match) internal matches;

    function getMatch(uint256 id) external view returns (Match memory) {
        return matches[id];
    }

    function createMatch(address opponent, address referee) external payable returns (uint256 id) {
        if (msg.value == 0) revert ZeroStake();
        if (
            opponent == address(0) ||
            referee == address(0) ||
            opponent == msg.sender ||
            referee == msg.sender ||
            referee == opponent
        ) revert InvalidAddress();

        id = ++matchCount;
        matches[id] = Match({
            creator: msg.sender,
            opponent: opponent,
            referee: referee,
            stake: msg.value,
            joinedAt: 0,
            status: Status.Open
        });
        emit MatchCreated(id, msg.sender, opponent, referee, msg.value);
    }

    function joinMatch(uint256 id) external payable {
        Match storage m = matches[id];
        if (m.status != Status.Open) revert WrongStatus();
        if (msg.sender != m.opponent) revert NotOpponent();
        if (msg.value != m.stake) revert WrongStake();

        m.status = Status.Joined;
        m.joinedAt = block.timestamp;
        emit MatchJoined(id, block.timestamp);
    }

    function declareWinner(uint256 id, address winner) external {
        Match storage m = matches[id];
        if (m.status != Status.Joined) revert WrongStatus();
        if (msg.sender != m.referee) revert NotReferee();
        if (winner != m.creator && winner != m.opponent) revert NotPlayer();

        m.status = Status.Settled;
        uint256 payout = m.stake * 2;
        emit MatchSettled(id, winner, payout);
        _send(winner, payout);
    }

    function cancelMatch(uint256 id) external {
        Match storage m = matches[id];
        if (m.status != Status.Open) revert WrongStatus();
        if (msg.sender != m.creator) revert NotCreator();

        m.status = Status.Cancelled;
        emit MatchCancelled(id);
        _send(m.creator, m.stake);
    }

    function claimTimeout(uint256 id) external {
        Match storage m = matches[id];
        if (m.status != Status.Joined) revert WrongStatus();
        if (block.timestamp < m.joinedAt + TIMEOUT) revert TooEarly();

        m.status = Status.Refunded;
        emit MatchRefunded(id);
        _send(m.creator, m.stake);
        _send(m.opponent, m.stake);
    }

    function _send(address to, uint256 amount) private {
        (bool ok, ) = payable(to).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
