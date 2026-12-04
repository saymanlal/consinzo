// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract OrderTracker {
    enum Status { Pending, Shipped, Delivered, Cancelled }
    Status public status;

    constructor() {
        status = Status.Pending;
    }

    function markShipped() external {
        // TODO: allow only from Pending
        revert("NOT_IMPLEMENTED");
    }

    function markDelivered() external {
        // TODO: allow only from Shipped
        revert("NOT_IMPLEMENTED");
    }

    function cancel() external {
        // TODO: allow only from Pending
        revert("NOT_IMPLEMENTED");
    }
}
