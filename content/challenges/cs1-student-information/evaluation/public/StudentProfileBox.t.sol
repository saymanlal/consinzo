// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/StudentProfileBox.sol";

contract StudentProfileBoxTest is Test {
    function testSetAndGetStudent() public {
        StudentProfileBox box = new StudentProfileBox();
        box.setStudent("Maya", 101, true);
        (string memory n, uint256 r, bool e) = box.getStudent();
        assertEq(n, "Maya");
        assertEq(r, 101);
        assertTrue(e);
    }
}
