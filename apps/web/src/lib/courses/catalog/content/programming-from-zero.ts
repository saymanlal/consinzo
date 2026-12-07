import type { CourseLessonContent } from "./types";

export const content: CourseLessonContent = {
  "mod-variables-state": [
    {
      title: "What is a state variable?",
      explain: [
        "A smart contract is a program stored on a blockchain. A state variable is a value the contract keeps between calls. You declare it at the top level of the contract, outside any function, and it lives in the contract's storage on chain.",
        "A variable declared inside a function is different. It exists only while the function runs and is then thrown away.",
        "State variables are the contract's long-term memory: balances, owners and settings all live there. Writing to one costs gas, the fee paid to run code on chain, so store only what you need.",
      ],
      example: {
        lang: "Solidity",
        code: `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Counter {
    uint256 public count; // state variable: kept on chain

    function increment() external {
        uint256 next = count + 1; // local variable: gone after the call
        count = next;
    }
}`,
        caption: "The count variable survives between calls, while next exists only inside one call.",
      },
      keyPoints: [
        "State variables are declared outside functions and persist on chain.",
        "Local variables live only for the length of one function call.",
        "Writing to storage costs gas, so keep stored data small.",
      ],
    },
    {
      title: "Reading state with view getters vs mutating state with setters",
      explain: [
        "A getter is a function that returns a stored value. In Solidity you mark it view, which is a promise that it reads state but never changes it. Because nothing changes, an app can call it directly on a node for free, without sending a transaction.",
        "A setter is a function that changes a stored value. A change must be recorded by the whole network, so it needs a transaction, costs gas and takes effect only once the transaction is included in a block. Keeping the two kinds apart makes it clear which calls are free reads and which ones change the contract.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Box {
    uint256 private value;

    // Free to call off chain: only reads.
    function get() external view returns (uint256) {
        return value;
    }

    // Needs a transaction: writes to storage.
    function set(uint256 newValue) external {
        value = newValue;
    }
}`,
        caption: "One function reads the stored number and the other replaces it.",
      },
      keyPoints: [
        "A view function reads state and cannot modify it.",
        "Reads can be done off chain for free; writes need a transaction and gas.",
        "Marking a variable public makes Solidity create a getter for you.",
      ],
    },
    {
      title: "Emitting events when state changes",
      explain: [
        "An event is a log entry that a contract writes while a transaction runs. Events are stored with the transaction's record, not in the contract's storage, so they are cheap to write. Contracts cannot read them back. They exist for the outside world.",
        "Apps, wallets and indexers (services that build searchable databases from chain data) listen for events to learn what happened without re-reading every variable. A good habit is to emit an event each time important state changes, and to include both who made the change and the new value. Marking a field indexed lets listeners filter by it.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Box {
    uint256 public value;

    event ValueChanged(address indexed by, uint256 oldValue, uint256 newValue);

    function set(uint256 newValue) external {
        uint256 old = value;
        value = newValue;
        emit ValueChanged(msg.sender, old, newValue);
    }
}`,
        caption: "Every call to set leaves a log entry that apps can listen for.",
      },
      keyPoints: [
        "Events are logs for off-chain readers; contracts cannot read them.",
        "Emit an event whenever important state changes.",
        "Indexed fields can be used to filter events.",
      ],
    },
  ],
  "mod-functions-control": [
    {
      title: "Function parameters and return values",
      explain: [
        "A function takes inputs called parameters and can hand back outputs called return values. In Solidity every parameter and return value has a declared type, such as uint256 for a whole number that is never negative.",
        "A function that only works with its inputs, and neither reads nor writes contract state, is marked pure. Pure functions are easy to test because the same inputs always give the same output.",
        "Solidity has no fractions. Dividing two whole numbers drops the remainder, so 7 divided by 2 is 3. Dividing by zero stops the call with an error.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Calculator {
    function add(uint256 a, uint256 b) external pure returns (uint256) {
        return a + b;
    }

    function divide(uint256 a, uint256 b)
        external
        pure
        returns (uint256 quotient, uint256 remainder)
    {
        quotient = a / b;
        remainder = a % b;
    }
}`,
        caption: "Two pure functions, one of which returns two named values.",
      },
      keyPoints: [
        "Parameters and return values always have explicit types.",
        "A pure function touches no contract state.",
        "Integer division rounds down and dividing by zero reverts.",
      ],
    },
    {
      title: "Using custom errors for invalid inputs",
      explain: [
        "When a function gets an input it cannot accept, it should revert. A revert stops the call and undoes every change made so far, as if the transaction had never run. The caller still pays for the gas used up to that point.",
        "A custom error is a named reason for the revert. You declare it once with the error keyword and trigger it with revert. Custom errors can carry values, which helps the caller see exactly what went wrong, and they cost less gas than long text messages. Check inputs at the top of the function, before changing anything.",
      ],
      example: {
        lang: "Solidity",
        code: `contract Calculator {
    error DivisionByZero();
    error Underflow(uint256 a, uint256 b);

    function subtract(uint256 a, uint256 b) external pure returns (uint256) {
        if (b > a) revert Underflow(a, b);
        return a - b;
    }

    function divide(uint256 a, uint256 b) external pure returns (uint256) {
        if (b == 0) revert DivisionByZero();
        return a / b;
    }
}`,
        caption: "Bad inputs are rejected with a named error before any math runs.",
      },
      keyPoints: [
        "A revert undoes all state changes made in the call.",
        "Custom errors are named, can carry data and are cheaper than text messages.",
        "Validate inputs first, then do the work.",
      ],
    },
    {
      title: "Enforcing bounds on counters and registries",
      explain: [
        "A bound is a limit a value must stay within, such as a counter that may never go above a maximum or below zero. Since Solidity 0.8 the language already reverts when a number overflows or underflows its type, but your own limits are usually much tighter than the type's.",
        "Check the bound before you write. If the new value would break the rule, revert with a clear error. The same idea applies to a registry, which is a stored list of entries: reject empty names, duplicates and entries past a size limit. These checks keep the stored state valid no matter who calls the contract.",
      ],
      example: {
        lang: "Solidity",
        code: `contract BoundedCounter {
    uint256 public constant MAX = 10;
    uint256 public count;
    error AboveMax();
    error BelowZero();
    function increment() external {
        if (count == MAX) revert AboveMax();
        count += 1;
    }
    function decrement() external {
        if (count == 0) revert BelowZero();
        count -= 1;
    }
}`,
        caption: "The counter can never leave the range 0 to 10.",
      },
      keyPoints: [
        "Solidity 0.8 and later reverts on overflow and underflow by default.",
        "Enforce your own limits with explicit checks and clear errors.",
        "Check before writing so stored state is always valid.",
      ],
    },
  ],
};
