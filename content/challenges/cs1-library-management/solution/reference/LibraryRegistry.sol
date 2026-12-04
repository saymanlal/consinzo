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
        require(bookId > 0 && bytes(title).length > 0, "Invalid");
        require(!books[bookId].exists, "Exists");
        books[bookId] = Book({ title: title, borrower: address(0), exists: true });
    }

    function borrowBook(uint256 bookId) external {
        Book storage b = books[bookId];
        require(b.exists, "Missing");
        require(b.borrower == address(0), "Already borrowed");
        b.borrower = msg.sender;
    }

    function returnBook(uint256 bookId) external {
        Book storage b = books[bookId];
        require(b.exists, "Missing");
        require(b.borrower == msg.sender, "Not borrower");
        b.borrower = address(0);
    }

    function getBorrower(uint256 bookId) external view returns (address) {
        require(books[bookId].exists, "Missing");
        return books[bookId].borrower;
    }
}
