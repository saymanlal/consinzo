// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title LuckyDraw
/// @notice BNB raffle. Players buy tickets, one ticket wins the whole pot.
///         The operator commits to a secret before sales start and reveals it to draw.
contract LuckyDraw {
    error SalesClosed();
    error SalesStillOpen();
    error WrongPrice(uint256 sent, uint256 required);
    error NoPlayers();
    error AlreadyDrawn();
    error InvalidReveal();
    error RevealWindowClosed();
    error RevealWindowOpen();
    error NotDrawn();
    error NotWinner();
    error AlreadyClaimed();
    error NothingToRefund();
    error TransferFailed();

    event TicketBought(address indexed player, uint256 ticketIndex);
    event WinnerDrawn(address indexed winner, uint256 ticketIndex);
    event PrizeClaimed(address indexed winner, uint256 amount);
    event Refunded(address indexed player, uint256 amount);

    /// @notice Time the operator has to reveal after sales end. After that, players get refunds.
    uint256 public constant REVEAL_WINDOW = 1 days;

    address public immutable operator;
    /// @notice keccak256(abi.encodePacked(secret)), published before the first ticket is sold.
    bytes32 public immutable commitment;
    uint256 public immutable ticketPrice;
    uint256 public immutable salesEnd;

    /// @notice One entry per ticket, in the order the tickets were bought.
    address[] public players;
    mapping(address => uint256) public ticketsOf;

    bool public drawn;
    address public winner;
    bool public prizeClaimed;

    constructor(bytes32 commitment_, uint256 ticketPrice_, uint256 salesEnd_) {
        operator = msg.sender;
        commitment = commitment_;
        ticketPrice = ticketPrice_;
        salesEnd = salesEnd_;
    }

    function playerCount() external view returns (uint256) {
        return players.length;
    }

    /// @notice Buy one ticket for exactly `ticketPrice` BNB.
    function buyTicket() external payable {
        if (block.timestamp >= salesEnd) revert SalesClosed();
        if (msg.value != ticketPrice) revert WrongPrice(msg.value, ticketPrice);
        players.push(msg.sender);
        ticketsOf[msg.sender] += 1;
        emit TicketBought(msg.sender, players.length - 1);
    }

    /// @notice Reveal the committed secret and pick the winning ticket.
    function draw(bytes32 secret) external {
        if (block.timestamp < salesEnd) revert SalesStillOpen();
        if (block.timestamp >= salesEnd + REVEAL_WINDOW) revert RevealWindowClosed();
        if (drawn) revert AlreadyDrawn();
        uint256 count = players.length;
        if (count == 0) revert NoPlayers();

        // TODO: VULNERABLE. `secret` is never checked against `commitment`, and the winning
        // ticket is derived from values every caller can read (or choose) before calling.
        secret;
        uint256 index = uint256(
            keccak256(abi.encodePacked(block.timestamp, block.number, msg.sender, count))
        ) % count;

        drawn = true;
        winner = players[index];
        emit WinnerDrawn(winner, index);
    }

    /// @notice The winner collects the whole pot.
    function claimPrize() external {
        if (!drawn) revert NotDrawn();
        if (msg.sender != winner) revert NotWinner();
        if (prizeClaimed) revert AlreadyClaimed();
        prizeClaimed = true;

        uint256 amount = address(this).balance;
        (bool ok, ) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit PrizeClaimed(msg.sender, amount);
    }

    /// @notice If the operator never reveals, every player takes their ticket money back.
    function refund() external {
        if (drawn) revert AlreadyDrawn();
        if (block.timestamp < salesEnd + REVEAL_WINDOW) revert RevealWindowOpen();
        uint256 tickets = ticketsOf[msg.sender];
        if (tickets == 0) revert NothingToRefund();
        ticketsOf[msg.sender] = 0;

        uint256 amount = tickets * ticketPrice;
        (bool ok, ) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit Refunded(msg.sender, amount);
    }
}
