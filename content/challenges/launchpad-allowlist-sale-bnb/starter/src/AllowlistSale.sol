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

    function setAllowlisted(address[] calldata users, bool allowed) external {
        // TODO 1: Only the owner may edit the allowlist (there is a modifier for that).
        // TODO 2: Set isAllowlisted[user] = allowed for every user and emit AllowlistUpdated.
    }

    function buy() external payable {
        // TODO 3: Revert with NotAllowlisted() if the caller is not on the allowlist.
        // TODO 4: Revert with SaleNotActive() unless startTime <= block.timestamp < endTime.
        // TODO 5: Revert with ZeroContribution() if no BNB was sent.
        // TODO 6: Revert with WalletCapExceeded() if this buy takes the caller past maxPerWallet,
        //         and with HardCapExceeded() if it takes totalRaised past hardCap.
        // TODO 7: Update contributed, totalRaised and purchased (msg.value * tokensPerBnb),
        //         then emit Purchased.
    }

    function withdrawProceeds() external {
        // TODO 8: Owner only. Revert with SaleNotEnded() before endTime.
        // TODO 9: Send the contract's whole BNB balance to the owner. Revert with
        //         TransferFailed() if the transfer fails, then emit ProceedsWithdrawn.
    }
}
