// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/EmployeeDirectory.sol";

contract EmployeeDirectoryTest is Test {
    function testOnboardUpdateOffboard() public {
        EmployeeDirectory hr = new EmployeeDirectory();
        address dev = address(0xDEAD);
        hr.onboard(dev, "Solidity Eng", 120_000);
        assertEq(hr.activeCount(), 1);
        hr.updateSalary(dev, 140_000);
        (, uint256 sal, bool act) = hr.employees(dev);
        assertEq(sal, 140_000);
        assertTrue(act);
        hr.offboard(dev);
        assertEq(hr.activeCount(), 0);
    }
}
