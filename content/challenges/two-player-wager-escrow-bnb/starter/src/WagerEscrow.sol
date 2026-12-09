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

    /// Creates a match. The BNB sent (msg.value) is the creator's stake. Match ids start at 1.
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
        // TODO: The match must be Open (WrongStatus), the caller must be the named
        // opponent (NotOpponent) and msg.value must equal the creator's stake (WrongStake).
        // Then mark it Joined and remember block.timestamp in joinedAt.
        revert("NOT_IMPLEMENTED");
    }

    function declareWinner(uint256 id, address winner) external {
        // TODO: Only a Joined match (WrongStatus), only the referee (NotReferee),
        // and the winner must be the creator or the opponent (NotPlayer).
        // Change the status BEFORE paying the winner both stakes.
        revert("NOT_IMPLEMENTED");
    }

    function cancelMatch(uint256 id) external {
        // TODO: Only while the match is still Open (WrongStatus) and only the creator (NotCreator).
        // Mark it Cancelled and refund the creator's stake.
        revert("NOT_IMPLEMENTED");
    }

    function claimTimeout(uint256 id) external {
        // TODO: Only a Joined match (WrongStatus), and only once TIMEOUT has passed
        // since joinedAt (TooEarly). Mark it Refunded, then return each player's own stake.
        revert("NOT_IMPLEMENTED");
    }

    function _send(address to, uint256 amount) private {
        (bool ok, ) = payable(to).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
