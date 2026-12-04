// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DecentralizedVoting {
    struct Candidate {
        string name;
        uint256 voteCount;
    }

    address public chairperson;
    bool public isOpen;
    Candidate[] public candidates;
    mapping(address => bool) public hasVoted;

    constructor() {
        chairperson = msg.sender;
        isOpen = true;
    }

    function addCandidate(string calldata name) external {
        // TODO: chairperson only, non-empty name
        revert("NOT_IMPLEMENTED");
    }

    function setVotingOpen(bool open) external {
        // TODO: chairperson only
        revert("NOT_IMPLEMENTED");
    }

    function vote(uint256 candidateId) external {
        // TODO: require isOpen, not voted yet, valid candidateId
        revert("NOT_IMPLEMENTED");
    }

    function winningCandidateName() external view returns (string memory) {
        // TODO: return name of candidate with highest voteCount (revert if no candidates)
        revert("NOT_IMPLEMENTED");
    }
}
