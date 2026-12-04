// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract OrderTracker {
    enum Status { Pending, Shipped, Delivered, Cancelled }
    Status public status;

    constructor() {
        status = Status.Pending;
    }

    function markShipped() external {
        require(status == Status.Pending, "Must be Pending");
        status = Status.Shipped;
    }

    function markDelivered() external {
        require(status == Status.Shipped, "Must be Shipped");
        status = Status.Delivered;
    }

    function cancel() external {
        require(status == Status.Pending, "Cannot cancel");
        status = Status.Cancelled;
    }
}
