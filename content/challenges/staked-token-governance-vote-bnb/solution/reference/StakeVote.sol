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
        require(amount > 0, "ZERO_AMOUNT");
        require(token.transferFrom(msg.sender, address(this), amount), "TRANSFER_FAILED");
        lockedBalance[msg.sender] += amount;
        emit Locked(msg.sender, amount);
    }

    function unlockTokens(uint256 amount) external {
        require(amount > 0, "ZERO_AMOUNT");
        require(amount <= lockedBalance[msg.sender], "INSUFFICIENT_LOCKED");
        require(block.timestamp >= lockedUntil[msg.sender], "VOTE_ACTIVE");
        lockedBalance[msg.sender] -= amount;
        require(token.transfer(msg.sender, amount), "TRANSFER_FAILED");
        emit Unlocked(msg.sender, amount);
    }

    function propose(string calldata description) external returns (uint256 id) {
        require(lockedBalance[msg.sender] >= proposalThreshold, "BELOW_THRESHOLD");
        id = proposalCount++;
        Proposal storage p = proposals[id];
        p.proposer = msg.sender;
        p.description = description;
        p.endTime = block.timestamp + votingPeriod;
        emit Proposed(id, msg.sender, description, p.endTime);
    }

    function vote(uint256 id, bool support) external {
        require(id < proposalCount, "UNKNOWN_PROPOSAL");
        Proposal storage p = proposals[id];
        require(block.timestamp < p.endTime, "VOTING_CLOSED");
        require(!hasVoted[id][msg.sender], "ALREADY_VOTED");

        uint256 weight = lockedBalance[msg.sender];
        require(weight > 0, "NO_VOTING_POWER");

        hasVoted[id][msg.sender] = true;
        if (support) {
            p.forVotes += weight;
        } else {
            p.againstVotes += weight;
        }

        if (p.endTime > lockedUntil[msg.sender]) {
            lockedUntil[msg.sender] = p.endTime;
        }
        emit Voted(id, msg.sender, support, weight);
    }

    function state(uint256 id) public view returns (ProposalState) {
        require(id < proposalCount, "UNKNOWN_PROPOSAL");
        Proposal storage p = proposals[id];
        if (block.timestamp < p.endTime) {
            return ProposalState.Active;
        }
        if (p.forVotes > p.againstVotes && p.forVotes + p.againstVotes >= quorum) {
            return ProposalState.Succeeded;
        }
        return ProposalState.Defeated;
    }

    function getVotes(uint256 id) external view returns (uint256 forVotes, uint256 againstVotes) {
        Proposal storage p = proposals[id];
        return (p.forVotes, p.againstVotes);
    }
}
