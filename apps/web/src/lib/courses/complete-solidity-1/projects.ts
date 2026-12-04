import type { AcademyGuidedProject } from "./types";

export const COMPLETE_SOLIDITY_1_PROJECTS: readonly AcademyGuidedProject[] = [
  {
    id: "cs1-proj-1",
    number: 1,
    title: "Student Registration System",
    summary:
      "Build an immutable university registrar contract that enrolls students by wallet/ID, stores academic profiles in structs, prevents duplicate enrollment, and exposes O(1) verification.",
    problemStatement:
      "Traditional student registries depend on isolated campus spreadsheets or centralized portals that are hard to verify across institutions. You will build an on-chain Student Registration contract where only the authorized registrar (`owner`) can enroll or update verified student statuses, while anyone can inspect public enrollment metadata transparently.",
    architecture: [
      "State: `address public registrar` assigned once in `constructor()` via `msg.sender`.",
      "Data model: `struct Student { uint256 id; string name; string program; bool active; uint256 enrolledAt; }` stored in `mapping(address => Student) private records` and `address[] private studentAddresses`.",
      "Access control: `onlyRegistrar` modifier guarding write operations (`registerStudent`, `setStudentStatus`).",
      "Events: `StudentRegistered(address indexed wallet, uint256 indexed id, string name)` and `StudentStatusUpdated(address indexed wallet, bool active)` for off-chain indexers."
    ],
    learningObjectives: [
      "Combine `struct`, `mapping`, and dynamic arrays without unbounded loops during reads.",
      "Protect administrative state transitions using `constructor` + custom errors + modifiers.",
      "Validate string inputs (`bytes(name).length > 0`) and prevent overwriting existing student records.",
      "Track immutable enrollment timestamps cleanly with `block.timestamp`."
    ],
    stepByStep: [
      {
        step: 1,
        title: "Define the SPDX header, Solidity version, custom errors, and Student struct",
        detail:
          "Pin `pragma solidity ^0.8.28;`, define `Unauthorized`, `ZeroAddress`, `EmptyName`, `AlreadyRegistered`, and `NotRegistered` errors, and design the `Student` struct.",
        code: `struct Student {
    uint256 id;
    string name;
    string program;
    bool active;
    uint256 enrolledAt;
}`
      },
      {
        step: 2,
        title: "Initialize the registrar role and storage structures",
        detail:
          "Store `address public immutable registrar`, an auto-incrementing `nextStudentId`, a `records` mapping keyed by student wallet, and an array for enumeration.",
        code: `address public immutable registrar;
uint256 public nextStudentId = 1;
mapping(address => Student) private records;
address[] private studentList;

constructor() {
    registrar = msg.sender;
}`
      },
      {
        step: 3,
        title: "Implement `registerStudent` with full defensive validation",
        detail:
          "Verify caller is registrar, wallet != `address(0)`, name and program are non-empty, and `records[wallet].id == 0`. Then assign ID, store struct, push address, and emit `StudentRegistered`."
      },
      {
        step: 4,
        title: "Add status management and public read getters",
        detail:
          "Expose `setActive(address wallet, bool active)` restricted to registrar, plus `getStudent(address wallet)` and `totalStudents()` view getters."
      }
    ],
    completeSourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StudentRegistry {
    error Unauthorized();
    error ZeroAddress();
    error EmptyInput();
    error AlreadyRegistered();
    error StudentNotFound();

    struct Student {
        uint256 id;
        string name;
        string program;
        bool active;
        uint256 enrolledAt;
    }

    address public immutable registrar;
    uint256 public nextStudentId = 1;

    mapping(address => Student) private records;
    address[] private studentList;

    event StudentRegistered(address indexed wallet, uint256 indexed id, string name, string program);
    event StudentStatusChanged(address indexed wallet, bool active);

    modifier onlyRegistrar() {
        if (msg.sender != registrar) revert Unauthorized();
        _;
    }

    constructor() {
        registrar = msg.sender;
    }

    function registerStudent(
        address wallet,
        string calldata name,
        string calldata program
    ) external onlyRegistrar returns (uint256 assignedId) {
        if (wallet == address(0)) revert ZeroAddress();
        if (bytes(name).length == 0 || bytes(program).length == 0) revert EmptyInput();
        if (records[wallet].id != 0) revert AlreadyRegistered();

        assignedId = nextStudentId++;
        records[wallet] = Student({
            id: assignedId,
            name: name,
            program: program,
            active: true,
            enrolledAt: block.timestamp
        });
        studentList.push(wallet);

        emit StudentRegistered(wallet, assignedId, name, program);
    }

    function setActive(address wallet, bool active) external onlyRegistrar {
        if (records[wallet].id == 0) revert StudentNotFound();
        records[wallet].active = active;
        emit StudentStatusChanged(wallet, active);
    }

    function getStudent(address wallet) external view returns (Student memory) {
        if (records[wallet].id == 0) revert StudentNotFound();
        return records[wallet];
    }

    function totalStudents() external view returns (uint256) {
        return studentList.length;
    }
}`,
    functionExplanations: [
      {
        signature: "constructor()",
        explanation: "Sets `immutable registrar = msg.sender` permanently at deployment time—no storage slot read fee on later calls."
      },
      {
        signature: "registerStudent(address wallet, string calldata name, string calldata program)",
        explanation: "Enforces non-zero address, non-empty strings, uniqueness (`id == 0`), creates the `Student` record, and emits an indexed event."
      },
      {
        signature: "setActive(address wallet, bool active)",
        explanation: "Lets the registrar suspend or reactivate a student's active status without erasing immutable enrollment history."
      },
      {
        signature: "getStudent(address wallet) / totalStudents()",
        explanation: "Provides O(1) constant-gas lookup by student address and quick count checks."
      }
    ],
    testCases: [
      {
        name: "Registrar enrolls a student and assigns sequential ID 1",
        assertion: "Calling `registerStudent(alice, \"Alice\", \"Web3\")` stores `id == 1`, `active == true`, and increments `totalStudents()` to 1."
      },
      {
        name: "Non-registrar call is rejected",
        assertion: "Calling `registerStudent` or `setActive` from a random wallet reverts with `Unauthorized()`."
      },
      {
        name: "Duplicate registration is blocked",
        assertion: "Registering the same wallet twice reverts with `AlreadyRegistered()`."
      }
    ],
    deploymentInstructions: [
      "Open Remix IDE or Foundry, select Solidity compiler version `0.8.28`.",
      "Compile `StudentRegistry.sol` with 0 errors and 0 warnings.",
      "Deploy to Remix VM (or Sepolia testnet via MetaMask) — constructor needs zero arguments.",
      "Call `registerStudent` from the deployer account, then inspect `getStudent(wallet)` to verify stored data."
    ],
    securityConsiderations: [
      "Do not store sensitive PII (national IDs, passwords, emails) in plain text on-chain—remember blockchain state is publicly readable.",
      "Use `immutable registrar` and strict `onlyRegistrar` checks so unauthorized callers cannot forge student status.",
      "Complete matching SolveDeck challenges (`cs1-student-id-mapping` and `cs1-decentralized-student-records`) to verify your implementation server-side."
    ],
    requiredChallengeSlugs: ["cs1-student-id-mapping", "cs1-decentralized-student-records"]
  },
  {
    id: "cs1-proj-2",
    number: 2,
    title: "Decentralized Voting System",
    summary:
      "Create a tamper-proof election smart contract supporting proposal registration, one-person-one-vote enforcement, voting deadlines, and verifiable winner computation.",
    problemStatement:
      "Paper ballots and opaque centralized polls are vulnerable to silent tally edits and double voting. You will build an on-chain Decentralized Voting contract where every voter can cast at most one vote before a fixed closing timestamp and anyone can independently verify the tally.",
    architecture: [
      "Lifecycle enum: `ElectionState` controlled via `votingOpen` + `votingEndTime` deadline.",
      "Data model: `Proposal[] public proposals` containing `name` and `voteCount`, plus `mapping(address => bool) public hasVoted`.",
      "Guards: prevents double voting (`!hasVoted[msg.sender]`), out-of-range proposal IDs, and late votes (`block.timestamp <= votingEndTime`).",
      "Events: `ProposalAdded(uint256 indexed id, string name)` and `VoteCast(address indexed voter, uint256 indexed proposalId)`."
    ],
    learningObjectives: [
      "Enforce strict one-address-one-vote state guarantees with boolean mappings.",
      "Combine `block.timestamp` election deadlines with clean boundary validation.",
      "Bound arrays to safe sizes when aggregating winners inside view functions.",
      "Emit structured events so dashboards update tallies live without re-scanning all transactions."
    ],
    stepByStep: [
      {
        step: 1,
        title: "Model Proposal struct and election deadline",
        detail:
          "Track `Proposal { string name; uint256 voteCount; }`, `admin`, `votingEnd`, and `mapping(address => bool) public hasVoted`."
      },
      {
        step: 2,
        title: "Add proposals during setup or via constructor",
        detail:
          "Allow admin to call `addProposal(string calldata name)` (checking non-empty string and before end time) so options stay clean and transparent."
      },
      {
        step: 3,
        title: "Implement `vote(uint256 proposalId)`",
        detail:
          "Check deadline hasn't passed, voter hasn't voted, and `proposalId < proposals.length`. Set `hasVoted[msg.sender] = true` first, increment `voteCount`, emit `VoteCast`."
      },
      {
        step: 4,
        title: "Expose `winningProposal()` getter",
        detail:
          "Iterate over the bounded proposal list in a `view` function to compute the leading proposal ID and vote tally cleanly."
      }
    ],
    completeSourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract DecentralizedVoting {
    error OnlyAdmin();
    error VotingClosed();
    error AlreadyVoted();
    error InvalidProposal();
    error EmptyProposalName();

    struct Proposal {
        string name;
        uint256 voteCount;
    }

    address public immutable admin;
    uint256 public immutable votingEnd;

    Proposal[] public proposals;
    mapping(address => bool) public hasVoted;

    event ProposalAdded(uint256 indexed proposalId, string name);
    event VoteCast(address indexed voter, uint256 indexed proposalId);

    constructor(uint256 durationSeconds) {
        admin = msg.sender;
        votingEnd = block.timestamp + durationSeconds;
    }

    function addProposal(string calldata name) external {
        if (msg.sender != admin) revert OnlyAdmin();
        if (block.timestamp > votingEnd) revert VotingClosed();
        if (bytes(name).length == 0) revert EmptyProposalName();

        uint256 id = proposals.length;
        proposals.push(Proposal({name: name, voteCount: 0}));
        emit ProposalAdded(id, name);
    }

    function vote(uint256 proposalId) external {
        if (block.timestamp > votingEnd) revert VotingClosed();
        if (hasVoted[msg.sender]) revert AlreadyVoted();
        if (proposalId >= proposals.length) revert InvalidProposal();

        hasVoted[msg.sender] = true;
        proposals[proposalId].voteCount += 1;

        emit VoteCast(msg.sender, proposalId);
    }

    function proposalCount() external view returns (uint256) {
        return proposals.length;
    }

    function winningProposal() external view returns (uint256 winnerId, string memory winnerName, uint256 votes) {
        if (proposals.length == 0) revert InvalidProposal();

        uint256 bestIndex = 0;
        uint256 highest = proposals[0].voteCount;
        for (uint256 i = 1; i < proposals.length; i++) {
            if (proposals[i].voteCount > highest) {
                highest = proposals[i].voteCount;
                bestIndex = i;
            }
        }
        return (bestIndex, proposals[bestIndex].name, highest);
    }
}`,
    functionExplanations: [
      {
        signature: "constructor(uint256 durationSeconds)",
        explanation: "Locks the election admin and calculates the immutable deadline `block.timestamp + durationSeconds`."
      },
      {
        signature: "addProposal(string calldata name)",
        explanation: "Allows the admin to register non-empty ballot choices while voting is still open."
      },
      {
        signature: "vote(uint256 proposalId)",
        explanation: "Checks deadline, one-vote guarantee, and valid index, marks `hasVoted[msg.sender] = true`, increments tally, and logs `VoteCast`."
      },
      {
        signature: "winningProposal()",
        explanation: "Scans proposals off-chain via free `view` call to return current leader ID, title, and count."
      }
    ],
    testCases: [
      {
        name: "Multiple voters vote cleanly and leader updates",
        assertion: "Voter A votes for Proposal 0, Voter B & C vote for Proposal 1 -> `winningProposal()` returns Proposal 1 with 2 votes."
      },
      {
        name: "Double vote from same wallet reverts",
        assertion: "Second call to `vote()` from an address with `hasVoted == true` reverts with `AlreadyVoted()`."
      },
      {
        name: "Out-of-bounds proposal index reverts",
        assertion: "Voting for `proposalId >= proposals.length` reverts with `InvalidProposal()`."
      }
    ],
    deploymentInstructions: [
      "Compile with `solc 0.8.28`.",
      "Deploy passing `durationSeconds` (e.g., `86400` for a 24-hour election).",
      "Call `addProposal(\"Option A\")` and `addProposal(\"Option B\")` from the admin wallet.",
      "Switch accounts and call `vote(0)` or `vote(1)`, then query `winningProposal()`."
    ],
    securityConsiderations: [
      "Real-world elections that require Sybil resistance (one human = one vote) pair `hasVoted` with an approved voter allowlist or Merkle proof.",
      "Public on-chain votes reveal who voted for what before polls close unless commit-reveal encryption is added.",
      "Pass SolveDeck challenge `cs1-voting-contract` to earn server-verified completion for this project."
    ],
    requiredChallengeSlugs: ["cs1-voting-contract"]
  },
  {
    id: "cs1-proj-3",
    number: 3,
    title: "Certificate Verification System",
    summary:
      "Build a cryptographic credential issuance and revocation registry where institutions issue verifiable certificates and employers confirm authenticity in O(1) time.",
    problemStatement:
      "Fake resumes and forged PDF certificates cost universities and employers millions every year. You will design an immutable Certificate Verification contract allowing an authorized issuer to mint tamper-proof certificate records (keyed by ID/hash), revoke compromised credentials, and let anyone verify authenticity instantly.",
    architecture: [
      "Issuer role: `address public immutable issuer` set at deployment.",
      "Credential storage: `struct Certificate { string recipientName; string courseName; uint256 issuedAt; bool valid; }` mapped by unique `uint256` or `bytes32` ID.",
      "Prevent overwriting: forbid reusing an already-issued certificate ID.",
      "Revocation support: `revokeCertificate(uint256 certId)` flips `valid = false` without deleting audit history."
    ],
    learningObjectives: [
      "Design O(1) verifiable mapping registries suited for real-world identity and credential apps.",
      "Prevent replay or silent overwriting of previously issued certificate IDs.",
      "Implement explicit revocation semantics (`valid = false`) rather than destroying historical provenance.",
      "Emit rich verification events (`CertificateIssued`, `CertificateRevoked`) for block explorers."
    ],
    stepByStep: [
      {
        step: 1,
        title: "Create the `Certificate` struct and issuer authorization guard",
        detail:
          "Store recipient name, course title, timestamp, existence flag (`exists`), and validity flag (`valid`)."
      },
      {
        step: 2,
        title: "Implement `issueCertificate` with uniqueness checks",
        detail:
          "Verify `msg.sender == issuer`, non-empty metadata, and `!certificates[certId].exists` before saving the record."
      },
      {
        step: 3,
        title: "Implement `revokeCertificate`",
        detail:
          "Allow the issuer to mark an issued certificate `valid = false` cleanly while preserving historical `recipientName` and `issuedAt`."
      },
      {
        step: 4,
        title: "Implement public `verifyCertificate(uint256 certId)` view function",
        detail:
          "Return validity status along with recipient name, course title, and issue date."
      }
    ],
    completeSourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CertificateVerification {
    error OnlyIssuer();
    error CertificateAlreadyExists();
    error CertificateNotFound();
    error AlreadyRevoked();
    error EmptyField();

    struct Certificate {
        string recipientName;
        string courseName;
        uint256 issuedAt;
        bool valid;
        bool exists;
    }

    address public immutable issuer;
    mapping(uint256 => Certificate) private certificates;

    event CertificateIssued(uint256 indexed certId, string recipientName, string courseName, uint256 issuedAt);
    event CertificateRevoked(uint256 indexed certId, uint256 revokedAt);

    modifier onlyIssuer() {
        if (msg.sender != issuer) revert OnlyIssuer();
        _;
    }

    constructor() {
        issuer = msg.sender;
    }

    function issueCertificate(
        uint256 certId,
        string calldata recipientName,
        string calldata courseName
    ) external onlyIssuer {
        if (certificates[certId].exists) revert CertificateAlreadyExists();
        if (bytes(recipientName).length == 0 || bytes(courseName).length == 0) revert EmptyField();

        certificates[certId] = Certificate({
            recipientName: recipientName,
            courseName: courseName,
            issuedAt: block.timestamp,
            valid: true,
            exists: true
        });

        emit CertificateIssued(certId, recipientName, courseName, block.timestamp);
    }

    function revokeCertificate(uint256 certId) external onlyIssuer {
        Certificate storage cert = certificates[certId];
        if (!cert.exists) revert CertificateNotFound();
        if (!cert.valid) revert AlreadyRevoked();

        cert.valid = false;
        emit CertificateRevoked(certId, block.timestamp);
    }

    function verifyCertificate(
        uint256 certId
    ) external view returns (bool isValid, string memory recipientName, string memory courseName, uint256 issuedAt) {
        Certificate storage cert = certificates[certId];
        if (!cert.exists) revert CertificateNotFound();
        return (cert.valid, cert.recipientName, cert.courseName, cert.issuedAt);
    }
}`,
    functionExplanations: [
      {
        signature: "issueCertificate(uint256 certId, string recipientName, string courseName)",
        explanation: "Mints a unique credential record with block timestamp and emits `CertificateIssued`."
      },
      {
        signature: "revokeCertificate(uint256 certId)",
        explanation: "Flips `valid` to `false` for mistaken or invalidated diplomas while retaining issue provenance."
      },
      {
        signature: "verifyCertificate(uint256 certId)",
        explanation: "Lets any verifier check credential authenticity in one zero-gas off-chain `view` read."
      }
    ],
    testCases: [
      {
        name: "Issuer issues and verifier reads valid credential",
        assertion: "Calling `verifyCertificate(101)` returns `(true, recipientName, courseName, issuedAt)`."
      },
      {
        name: "Revoked certificate immediately reports invalid",
        assertion: "After `revokeCertificate(101)`, `verifyCertificate(101)` returns `isValid == false`."
      },
      {
        name: "Unauthorized wallet cannot issue or revoke",
        assertion: "Non-issuer calls revert with `OnlyIssuer()`."
      }
    ],
    deploymentInstructions: [
      "Compile `CertificateVerification.sol` using Solidity `0.8.28`.",
      "Deploy from your institution/admin wallet address.",
      "Call `issueCertificate(1001, \"Sayman Lal\", \"Complete Solidity - 1\")` and verify via `verifyCertificate(1001)`."
    ],
    securityConsiderations: [
      "Never reuse certificate IDs—the `exists` guard stops compromised scripts from silently replacing an existing diploma.",
      "If issuer key rotation is needed in production, extend ownership to an ERC-173 two-step ownership transfer (`Ownable2Step`).",
      "Pass SolveDeck challenge `cs1-certificate-verification` to earn server-verified completion for this project."
    ],
    requiredChallengeSlugs: ["cs1-certificate-verification"]
  },
  {
    id: "cs1-proj-4",
    number: 4,
    title: "Simple Crowdfunding System",
    summary:
      "Build a trustless ETH escrow campaign with a funding goal, deadline enforcement, creator payout upon goal completion, and reentrancy-safe donor refunds upon failure.",
    problemStatement:
      "Centralized crowdfunding platforms charge steep fees and force backers to trust intermediary custody. You will engineer a trustless Crowdfunding smart contract where Ether is locked transparently: if contributions hit the target goal before the deadline, the creator withdraws funds; otherwise every backer reclaims 100% of their exact ETH contribution.",
    architecture: [
      "State: `creator`, `goal`, `deadline`, `totalRaised`, `claimed`, and `mapping(address => uint256) public contributions`.",
      "Payable deposit path: `contribute() external payable` accumulating `contributions[msg.sender]` and `totalRaised` before `deadline`.",
      "Payout path: `claimFunds()` locked strictly to `creator` when `block.timestamp >= deadline && totalRaised >= goal && !claimed`.",
      "Refund path: Pull-payment `refund()` resetting `contributions[msg.sender] = 0` BEFORE sending ETH via `.call{value: amount}(\"\")`."
    ],
    learningObjectives: [
      "Handle `payable` ETH deposits accurately in `wei` (`msg.value`).",
      "Enforce mutually exclusive campaign outcomes (success payout vs failure refund).",
      "Eliminate reentrancy vulnerabilities using strict Checks-Effects-Interactions + pull refunds.",
      "Use safe `.call{value: ...}(\"\")` instead of gas-limited `.transfer()`."
    ],
    stepByStep: [
      {
        step: 1,
        title: "Initialize goal, deadline, and immutable creator",
        detail:
          "Validate `goal > 0` and `durationSeconds > 0` inside `constructor(uint256 _goal, uint256 durationSeconds)`."
      },
      {
        step: 2,
        title: "Accept deposits via `contribute() external payable`",
        detail:
          "Require `block.timestamp < deadline` and `msg.value > 0`. Update `contributions[msg.sender] += msg.value` and `totalRaised += msg.value`."
      },
      {
        step: 3,
        title: "Implement `claimFunds()` for goal success",
        detail:
          "Check `msg.sender == creator`, `block.timestamp >= deadline`, `totalRaised >= goal`, and `!claimed`. Mark `claimed = true` BEFORE `.call{value: totalRaised}(\"\")`."
      },
      {
        step: 4,
        title: "Implement `refund()` for failed campaigns",
        detail:
          "Check `block.timestamp >= deadline`, `totalRaised < goal`, and `contributions[msg.sender] > 0`. Zero balance BEFORE calling `.call{value: contributed}(\"\")`."
      }
    ],
    completeSourceCode: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SimpleCrowdfunding {
    error OnlyCreator();
    error InvalidGoalOrDuration();
    error CampaignEnded();
    error CampaignStillActive();
    error ZeroContribution();
    error GoalNotReached();
    error GoalWasReached();
    error AlreadyClaimed();
    error NothingToRefund();
    error TransferFailed();

    address public immutable creator;
    uint256 public immutable goal;
    uint256 public immutable deadline;

    uint256 public totalRaised;
    bool public claimed;
    mapping(address => uint256) public contributions;

    event Contributed(address indexed backer, uint256 amount);
    event FundsClaimed(address indexed creator, uint256 amount);
    event Refunded(address indexed backer, uint256 amount);

    constructor(uint256 _goal, uint256 durationSeconds) {
        if (_goal == 0 || durationSeconds == 0) revert InvalidGoalOrDuration();
        creator = msg.sender;
        goal = _goal;
        deadline = block.timestamp + durationSeconds;
    }

    function contribute() external payable {
        if (block.timestamp >= deadline) revert CampaignEnded();
        if (msg.value == 0) revert ZeroContribution();

        contributions[msg.sender] += msg.value;
        totalRaised += msg.value;

        emit Contributed(msg.sender, msg.value);
    }

    function claimFunds() external {
        if (msg.sender != creator) revert OnlyCreator();
        if (block.timestamp < deadline) revert CampaignStillActive();
        if (totalRaised < goal) revert GoalNotReached();
        if (claimed) revert AlreadyClaimed();

        claimed = true;
        uint256 payout = address(this).balance;
        (bool ok, ) = payable(creator).call{value: payout}("");
        if (!ok) revert TransferFailed();

        emit FundsClaimed(creator, payout);
    }

    function refund() external {
        if (block.timestamp < deadline) revert CampaignStillActive();
        if (totalRaised >= goal) revert GoalWasReached();

        uint256 amount = contributions[msg.sender];
        if (amount == 0) revert NothingToRefund();

        contributions[msg.sender] = 0;
        (bool ok, ) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit Refunded(msg.sender, amount);
    }
}`,
    functionExplanations: [
      {
        signature: "contribute() external payable",
        explanation: "Accepts ETH before deadline, increments per-backer ledger `contributions[msg.sender]` and `totalRaised`."
      },
      {
        signature: "claimFunds()",
        explanation: "Marks `claimed = true` first and sends raised ETH to `creator` once deadline passed and goal succeeded."
      },
      {
        signature: "refund()",
        explanation: "Zeroes `contributions[msg.sender]` first (CEI pattern) so a reentrant contract cannot claim two refunds when a campaign fails."
      }
    ],
    testCases: [
      {
        name: "Successful campaign lets creator claim funds after deadline",
        assertion: "Contributions >= `goal`, time advances past `deadline`, `claimFunds()` transfers contract ETH to `creator` and blocks second claim."
      },
      {
        name: "Failed campaign allows each backer to withdraw exact refund",
        assertion: "Total raised < `goal` after `deadline` -> `refund()` restores donor ETH and resets `contributions[backer]` to 0."
      },
      {
        name: "Refund blocked while campaign active or goal met",
        assertion: "Calling `refund()` before deadline or when `totalRaised >= goal` reverts."
      }
    ],
    deploymentInstructions: [
      "Compile with `solc 0.8.28`.",
      "Deploy passing `goal` in wei (e.g., `1000000000000000000` for 1 ETH) and `durationSeconds` (e.g., `3600`).",
      "Test contributions from multiple accounts via Remix's Value input field, warp time in local Foundry/VM tests, and verify both payout & refund paths."
    ],
    securityConsiderations: [
      "Using `address(this).balance` inside `claimFunds()` handles accidental force-sent ETH (`selfdestruct`/coinbase) cleanly, while `totalRaised` determines goal qualification accurately.",
      "Always follow CEI (`contributions[msg.sender] = 0` before `.call`) and add OpenZeppelin `ReentrancyGuard` in multi-function treasuries.",
      "Complete matching SolveDeck challenges (`cs1-crowdfunding` and `cs1-crowdfunding-platform`) to verify your implementation server-side."
    ],
    requiredChallengeSlugs: ["cs1-crowdfunding", "cs1-crowdfunding-platform"]
  }
];
