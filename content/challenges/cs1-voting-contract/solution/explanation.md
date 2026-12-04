# Solution Walkthrough: Voting Contract

The reference implementation in `src/DecentralizedVoting.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `isOpen && !hasVoted[msg.sender] && candidateId < candidates.length` inside `vote()`.
