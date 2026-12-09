// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title AllowlistSale
/// @notice Fixed-price launchpad presale paid in BNB, open only to allowlisted wallets.
/// @dev Tokens are credited in `purchased` and distributed later by a claim contract.
contract AllowlistSale {
    error NotOwner();
    error NotAllowlisted();
    error SaleNotActive();
    error SaleNotEnded();
    error ZeroContribution();
    error WalletCapExceeded();
    error HardCapExceeded();
    error TransferFailed();

    event AllowlistUpdated(address indexed user, bool allowed);
    event Purchased(address indexed buyer, uint256 bnbAmount, uint256 tokenAmount);
    event ProceedsWithdrawn(address indexed to, uint256 amount);

    address public immutable owner;
    uint256 public immutable startTime;
    uint256 public immutable endTime;
    /// @notice Whole tokens per whole BNB. Both use 18 decimals, so token units = wei * tokensPerBnb.
    uint256 public immutable tokensPerBnb;
    /// @notice Maximum BNB (in wei) a single wallet may contribute in total.
    uint256 public immutable maxPerWallet;
    /// @notice Maximum BNB (in wei) the whole sale may raise.
    uint256 public immutable hardCap;

    uint256 public totalRaised;
    mapping(address => bool) public isAllowlisted;
    mapping(address => uint256) public contributed;
    mapping(address => uint256) public purchased;

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(
        uint256 startTime_,
        uint256 endTime_,
        uint256 tokensPerBnb_,
        uint256 maxPerWallet_,
        uint256 hardCap_
    ) {
        require(startTime_ < endTime_, "BAD_WINDOW");
        require(tokensPerBnb_ > 0 && maxPerWallet_ > 0 && hardCap_ >= maxPerWallet_, "BAD_PARAMS");
        owner = msg.sender;
        startTime = startTime_;
        endTime = endTime_;
        tokensPerBnb = tokensPerBnb_;
        maxPerWallet = maxPerWallet_;
        hardCap = hardCap_;
    }

    function setAllowlisted(address[] calldata users, bool allowed) external onlyOwner {
        for (uint256 i = 0; i < users.length; i++) {
            isAllowlisted[users[i]] = allowed;
            emit AllowlistUpdated(users[i], allowed);
        }
    }

    function buy() external payable {
        if (!isAllowlisted[msg.sender]) revert NotAllowlisted();
        if (block.timestamp < startTime || block.timestamp >= endTime) revert SaleNotActive();
        if (msg.value == 0) revert ZeroContribution();
        if (contributed[msg.sender] + msg.value > maxPerWallet) revert WalletCapExceeded();
        if (totalRaised + msg.value > hardCap) revert HardCapExceeded();

        uint256 tokens = msg.value * tokensPerBnb;
        contributed[msg.sender] += msg.value;
        totalRaised += msg.value;
        purchased[msg.sender] += tokens;

        emit Purchased(msg.sender, msg.value, tokens);
    }

    function withdrawProceeds() external onlyOwner {
        if (block.timestamp < endTime) revert SaleNotEnded();
        uint256 amount = address(this).balance;
        (bool ok, ) = payable(owner).call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit ProceedsWithdrawn(owner, amount);
    }
}
