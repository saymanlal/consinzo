import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "mod-sec-core": [
    {
      title: "Why tx.origin enables phishing relays",
      explain: [
        "Solidity gives a function two ways to ask who is calling. msg.sender is the direct caller, which may be a user or another contract. tx.origin is the account that signed the transaction at the very start of the call chain.",
        "Using tx.origin for permission checks is dangerous. An attacker builds a contract and tricks the owner into calling it, for example with a fake airdrop claim. The attacker's contract then calls the victim contract. tx.origin is still the owner, so the check passes and the attacker's code acts with the owner's rights. Checking msg.sender stops this, because msg.sender would be the attacker's contract.",
      ],
      example: {
        lang: "Solidity",
        code: `// Vulnerable: any contract the owner interacts with can drain the wallet.
function withdrawAll(address to) external {
    require(tx.origin == owner, "not owner");
    payable(to).transfer(address(this).balance);
}

// Fixed: only a direct call from the owner passes.
function withdrawAllSafe(address to) external {
    if (msg.sender != owner) revert NotOwner();
    (bool ok, ) = to.call{value: address(this).balance}("");
    if (!ok) revert TransferFailed();
}`,
        caption: "The first function trusts the original signer; the second trusts only the direct caller.",
      },
      keyPoints: [
        "tx.origin is the original signer, not the direct caller.",
        "A malicious contract in the middle keeps tx.origin unchanged.",
        "Use msg.sender for every permission check.",
      ],
    },
    {
      title: "Checks-Effects-Interactions & ReentrancyGuard",
      explain: [
        "Reentrancy happens when a contract calls an outside address and that address calls back in before the first call has finished. If balances have not been updated yet, the second call sees old state and can withdraw the same funds again.",
        "Checks-Effects-Interactions is the ordering that prevents it. First check the conditions, then update your own state, and only then call out. A reentrancy guard is a second layer: a lock that is set when a function starts and cleared when it ends, so any nested call into a guarded function reverts. Use both, since the guard also covers other functions that share the same state.",
      ],
      example: {
        lang: "Solidity",
        code: `import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract Vault is ReentrancyGuard {
    mapping(address => uint256) public balances;

    function withdraw() external nonReentrant {
        uint256 amount = balances[msg.sender];          // check
        if (amount == 0) revert NothingToWithdraw();
        balances[msg.sender] = 0;                       // effect
        (bool ok, ) = msg.sender.call{value: amount}(""); // interaction
        if (!ok) revert TransferFailed();
    }
}`,
        caption: "The balance is cleared before ETH is sent, and a lock blocks any nested call.",
      },
      keyPoints: [
        "Sending ETH or calling another contract hands control to code you do not own.",
        "Update state before external calls.",
        "Add a reentrancy guard to functions that share state.",
      ],
    },
    {
      title: "EIP-712 domain separation & nonce consumption",
      explain: [
        "Contracts often accept a signed message instead of a direct call, so someone else can submit an action for the signer. The risk is replay: the same signature being used again, or used somewhere it was never meant for.",
        "EIP-712 is a standard for signing structured data. Each signature is tied to a domain: the app name, version, chain id and the address of the verifying contract. A signature made for one contract or chain will not verify on another. To stop reuse on the same contract, include a nonce in the message, a per-signer counter. The contract checks the nonce and increases it, so each signature works once.",
      ],
      example: {
        lang: "Solidity",
        code: `mapping(address => uint256) public nonces;

function release(address signer, address to, uint256 amount, bytes calldata sig) external {
    bytes32 structHash = keccak256(
        abi.encode(RELEASE_TYPEHASH, to, amount, nonces[signer]++)
    );
    // _hashTypedDataV4 mixes in the domain: name, version, chain id, this contract.
    bytes32 digest = _hashTypedDataV4(structHash);
    if (ECDSA.recover(digest, sig) != signer) revert InvalidSignature();
    _pay(to, amount);
}`,
        caption: "The digest is bound to this contract and chain, and the nonce is used up as it is read.",
      },
      keyPoints: [
        "The domain separator binds a signature to one contract on one chain.",
        "A nonce that increases on use makes each signature single-use.",
        "Use a tested library for signature recovery.",
      ],
    },
  ],
  "mod-sec-advanced": [
    {
      title: "Snapshot voting power before proposal creation",
      explain: [
        "In token governance, votes are weighted by how many tokens an account holds. If the contract reads balances at the moment of voting, an attacker can take a flash loan, repaid inside the same transaction, vote with a huge borrowed balance and repay it straight away.",
        "The defense is a snapshot. The token records each account's voting power over time in checkpoints. A proposal stores a snapshot point, and every vote is weighted by the voter's power at that past point, not now. The snapshot must be earlier than the block in which votes can be cast, so tokens acquired after a proposal appears carry no weight on it.",
      ],
      example: {
        lang: "Solidity",
        code: `function propose(bytes32 descriptionHash) external returns (uint256 id) {
    id = ++proposalCount;
    // Power is measured one block back, before this transaction existed.
    proposals[id].snapshot = block.number - 1;
}

function castVote(uint256 id, bool support) external {
    if (hasVoted[id][msg.sender]) revert AlreadyVoted();
    hasVoted[id][msg.sender] = true;
    uint256 weight = token.getPastVotes(msg.sender, proposals[id].snapshot);
    if (support) proposals[id].forVotes += weight;
    else proposals[id].againstVotes += weight;
}`,
        caption: "Votes are weighted by balances from a past block, so tokens borrowed now count for nothing.",
      },
      keyPoints: [
        "Reading live balances lets flash-loaned tokens vote.",
        "Weight votes by checkpointed power at a past snapshot.",
        "The snapshot must come before voting on the proposal can start.",
      ],
    },
    {
      title: "Guarding view functions against mid-execution LP reserve distortion",
      explain: [
        "A liquidity pool gives LP tokens to people who deposit. Other protocols often read a view function on the pool to price those LP tokens. During a withdrawal there can be a moment when the pool has already sent ETH out but has not yet updated its supply or reserves, so the view function returns a wrong price.",
        "The attacker uses the ETH callback to call a lending protocol that trusts the distorted price. No guarded function is re-entered, so a normal reentrancy guard does not help. This is read-only reentrancy. The fix is to make the price getter revert while the lock is held.",
      ],
      example: {
        lang: "Solidity",
        code: `uint256 private locked = 1;

modifier nonReentrant() {
    if (locked != 1) revert Reentrancy();
    locked = 2;
    _;
    locked = 1;
}

// View functions cannot set the lock, but they can refuse to answer while it is held.
function pricePerShare() external view returns (uint256) {
    if (locked != 1) revert Reentrancy();
    return (totalReserves * 1e18) / totalSupply;
}`,
        caption: "The price getter reverts if it is called while a state-changing function is still running.",
      },
      keyPoints: [
        "View functions can return wrong values in the middle of another call.",
        "A standard guard on write functions does not protect outside readers.",
        "Make price getters check the lock, and update state before sending funds.",
      ],
    },
  ],
};
