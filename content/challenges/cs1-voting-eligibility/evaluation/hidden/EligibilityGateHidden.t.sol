// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EligibilityGate.sol";

contract EligibilityGateHiddenTest is Test {
    function testHiddenSuspensionBlocksEvenAdult() public {
        EligibilityGate g = new EligibilityGate();
        address v = address(0xB0B);
        g.registerVoter(v);
        g.setSuspended(v, true);
        assertFalse(g.canVote(v, 30));
        g.setSuspended(v, false);
        assertTrue(g.canVote(v, 30));
    }
}
