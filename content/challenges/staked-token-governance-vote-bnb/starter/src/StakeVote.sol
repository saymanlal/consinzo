// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

interface IBEP20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/// @title StakeVote
/// @notice Community voting where voting power equals the BEP-20 tokens a member has locked.
contract StakeVote {
    enum ProposalState {
        Active,
        Defeated,
        Succeeded
    }

    struct Proposal {
        address proposer;
        string description;
        uint256 endTime;
        uint256 forVotes;
        uint256 againstVotes;
    }

    IBEP20 public immutable token;
    uint256 public immutable proposalThreshold;
    uint256 public immutable quorum;
    uint256 public immutable votingPeriod;

    uint256 public proposalCount;
    mapping(uint256 => Proposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    mapping(address => uint256) public lockedBalance;
    /// @notice Tokens of an address stay locked until this time (end of the latest active proposal it voted on).
    mapping(address => uint256) public lockedUntil;

    event Locked(address indexed user, uint256 amount);
    event Unlocked(address indexed user, uint256 amount);
    event Proposed(uint256 indexed id, address indexed proposer, string description, uint256 endTime);
    event Voted(uint256 indexed id, address indexed voter, bool support, uint256 weight);

    constructor(address token_, uint256 proposalThreshold_, uint256 quorum_, uint256 votingPeriod_) {
        require(token_ != address(0), "ZERO_TOKEN");
        require(votingPeriod_ > 0, "ZERO_PERIOD");
        token = IBEP20(token_);
        proposalThreshold = proposalThreshold_;
        quorum = quorum_;
        votingPeriod = votingPeriod_;
    }

    function lockTokens(uint256 amount) external {
        // TODO: reject a zero amount, pull `amount` tokens from msg.sender with transferFrom
        // (require it returns true) and add them to lockedBalance[msg.sender].
    }

    function unlockTokens(uint256 amount) external {
        // TODO: reject a zero amount or more than the locked balance.
        // TODO: revert while the caller still has a vote on an active proposal (see lockedUntil).
        // TODO: reduce lockedBalance first, then send the tokens back with transfer.
    }

    function propose(string calldata description) external returns (uint256 id) {
        // TODO: require lockedBalance[msg.sender] >= proposalThreshold.
        // TODO: use id = proposalCount++, store proposer, description and
        // endTime = block.timestamp + votingPeriod, then emit Proposed.
    }

    function vote(uint256 id, bool support) external {
        // TODO: the proposal must exist and block.timestamp must be before its endTime.
        // TODO: each address votes once per proposal; weight = lockedBalance[msg.sender] (must be > 0).
        // TODO: add the weight to forVotes or againstVotes, then extend lockedUntil[msg.sender]
        // to the proposal's endTime if that is later.
    }

    function state(uint256 id) public view returns (ProposalState) {
        // TODO: Active before endTime. After it: Succeeded only when forVotes > againstVotes
        // and forVotes + againstVotes >= quorum, otherwise Defeated. Revert for unknown ids.
        return ProposalState.Active;
    }

    function getVotes(uint256 id) external view returns (uint256 forVotes, uint256 againstVotes) {
        Proposal storage p = proposals[id];
        return (p.forVotes, p.againstVotes);
    }
}
