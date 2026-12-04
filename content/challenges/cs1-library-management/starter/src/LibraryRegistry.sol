// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract LibraryRegistry {
    struct Book {
        string title;
        address borrower;
        bool exists;
    }

    mapping(uint256 => Book) private books;

    function addBook(uint256 bookId, string calldata title) external {
        // TODO: add unique bookId
        revert("NOT_IMPLEMENTED");
    }

    function borrowBook(uint256 bookId) external {
        // TODO: allow if exists and currently unborrowed
        revert("NOT_IMPLEMENTED");
    }

    function returnBook(uint256 bookId) external {
        // TODO: allow only current borrower to reset borrower = address(0)
        revert("NOT_IMPLEMENTED");
    }

    function getBorrower(uint256 bookId) external view returns (address) {
        require(books[bookId].exists, "Missing");
        return books[bookId].borrower;
    }
}
