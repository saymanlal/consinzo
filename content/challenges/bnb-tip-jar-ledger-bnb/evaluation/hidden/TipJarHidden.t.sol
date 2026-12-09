// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipJar.sol";

contract TipJarHiddenTest is Test {
    function testHiddenSupportersAreTrackedSeparately() public {
        TipJar jar = new TipJar();
        address fan1 = address(0xF1);
        address fan2 = address(0xF2);
        vm.deal(fan1, 1 ether);
        vm.deal(fan2, 1 ether);

        vm.prank(fan1);
        jar.tip{value: 1}();
        vm.prank(fan2);
        jar.tip{value: 0.2 ether}();
        jar.tip{value: 0.3 ether}();

        assertEq(jar.tipsOf(fan1), 1);
        assertEq(jar.tipsOf(fan2), 0.2 ether);
        assertEq(jar.tipsOf(address(this)), 0.3 ether);
        assertEq(jar.totalTips(), 0.5 ether + 1);
        assertEq(jar.jarBalance(), jar.totalTips());
        assertEq(fan1.balance, 1 ether - 1);
    }

    function testHiddenRejectedZeroTipChangesNothing() public {
        TipJar jar = new TipJar();
        jar.tip{value: 0.1 ether}();
        vm.expectRevert(TipJar.NoTip.selector);
        jar.tip{value: 0}();
        assertEq(jar.tipsOf(address(this)), 0.1 ether);
        assertEq(jar.totalTips(), 0.1 ether);
        assertEq(jar.jarBalance(), 0.1 ether);
    }
}
