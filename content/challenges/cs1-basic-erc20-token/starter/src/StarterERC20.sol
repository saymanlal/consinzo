// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract StarterERC20 {
    string public name;
    string public symbol;
    uint8 public constant decimals = 18;
    uint256 public totalSupply;
    address public owner;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);

    constructor(string memory _name, string memory _symbol) {
        name = _name;
        symbol = _symbol;
        owner = msg.sender;
    }

    function mint(address to, uint256 amount) external {
        // TODO: owner only, non-zero recipient
        revert("NOT_IMPLEMENTED");
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        // TODO: transfer from msg.sender
        revert("NOT_IMPLEMENTED");
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        // TODO: set allowance[msg.sender][spender]
        revert("NOT_IMPLEMENTED");
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        // TODO: check & deduct allowance, move balance
        revert("NOT_IMPLEMENTED");
    }
}
