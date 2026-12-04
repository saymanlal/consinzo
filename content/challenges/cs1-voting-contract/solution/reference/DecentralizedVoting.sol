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

    modifier onlyChair() {
        require(msg.sender == chairperson, "Not chair");
        _;
    }

    function addCandidate(string calldata name) external onlyChair {
        require(bytes(name).length > 0, "Empty name");
        candidates.push(Candidate({ name: name, voteCount: 0 }));
    }

    function setVotingOpen(bool open) external onlyChair {
        isOpen = open;
    }

    function vote(uint256 candidateId) external {
        require(isOpen, "Closed");
        require(!hasVoted[msg.sender], "Already voted");
        require(candidateId < candidates.length, "Bad candidate");
        hasVoted[msg.sender] = true;
        candidates[candidateId].voteCount += 1;
    }

    function winningCandidateName() external view returns (string memory) {
        require(candidates.length > 0, "No candidates");
        uint256 topVotes;
        uint256 winIdx;
        for (uint256 i = 0; i < candidates.length; i++) {
            if (candidates[i].voteCount > topVotes) {
                topVotes = candidates[i].voteCount;
                winIdx = i;
            }
        }
        return candidates[winIdx].name;
    }
}
