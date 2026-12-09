// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

/// @title TaxToken
/// @notice BEP-20 style token that sends a percentage of every transfer to a treasury.
contract TaxToken {
    error NotOwner();
    error ZeroAddress();
    error InsufficientBalance();
    error InsufficientAllowance();
    error TaxTooHigh();

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
    event TaxBpsUpdated(uint256 oldBps, uint256 newBps);
    event TaxExemptUpdated(address indexed account, bool exempt);

    string public constant name = "Tax Token";
    string public constant symbol = "TAX";
    uint8 public constant decimals = 18;

    /// @notice 10% expressed in basis points (1 bp = 0.01%).
    uint256 public constant MAX_TAX_BPS = 1000;
    uint256 public constant BPS_DENOMINATOR = 10_000;

    address public immutable owner;
    address public immutable treasury;
    uint256 public taxBps;
    uint256 public totalSupply;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => bool) public isTaxExempt;

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address treasury_, uint256 initialSupply, uint256 taxBps_) {
        if (treasury_ == address(0)) revert ZeroAddress();
        if (taxBps_ > MAX_TAX_BPS) revert TaxTooHigh();
        owner = msg.sender;
        treasury = treasury_;
        taxBps = taxBps_;

        isTaxExempt[msg.sender] = true;
        isTaxExempt[treasury_] = true;

        totalSupply = initialSupply;
        balanceOf[msg.sender] = initialSupply;
        emit Transfer(address(0), msg.sender, initialSupply);
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _transfer(msg.sender, to, amount);
        return true;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        uint256 allowed = allowance[from][msg.sender];
        if (allowed < amount) revert InsufficientAllowance();
        if (allowed != type(uint256).max) {
            allowance[from][msg.sender] = allowed - amount;
        }
        _transfer(from, to, amount);
        return true;
    }

    function setTaxBps(uint256 newBps) external onlyOwner {
        if (newBps > MAX_TAX_BPS) revert TaxTooHigh();
        emit TaxBpsUpdated(taxBps, newBps);
        taxBps = newBps;
    }

    function setTaxExempt(address account, bool exempt) external onlyOwner {
        isTaxExempt[account] = exempt;
        emit TaxExemptUpdated(account, exempt);
    }

    function _transfer(address from, address to, uint256 amount) internal {
        if (to == address(0)) revert ZeroAddress();
        if (balanceOf[from] < amount) revert InsufficientBalance();

        uint256 tax = 0;
        if (!isTaxExempt[from] && !isTaxExempt[to]) {
            tax = (amount * taxBps) / BPS_DENOMINATOR;
        }
        uint256 received = amount - tax;

        balanceOf[from] -= amount;
        balanceOf[to] += received;
        emit Transfer(from, to, received);

        if (tax > 0) {
            balanceOf[treasury] += tax;
            emit Transfer(from, treasury, tax);
        }
    }
}
