// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EligibilityGate.sol";

contract EligibilityGateTest is Test {
    function testEligibilityRules() public {
        EligibilityGate g = new EligibilityGate();
        address v = address(0xA11CE);
        assertFalse(g.canVote(v, 22));
        g.registerVoter(v);
        assertTrue(g.canVote(v, 18));
        assertFalse(g.canVote(v, 17));
    }
}
