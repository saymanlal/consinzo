// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipWithMemo.sol";

/// A smart contract wallet that does real work (writes storage) when paid.
/// It needs more than the 2300 gas that transfer()/send() would forward.
contract BookkeepingCreator {
    uint256 public tipsSeen;
    uint256 public totalSeen;

    receive() external payable {
        tipsSeen += 1;
        totalSeen += msg.value;
    }
}

contract RejectingCreatorH {
    receive() external payable {
        revert();
    }
}

contract TipWithMemoHiddenTest is Test {
    address internal fan = address(0xFA11);

    function testHiddenSmartWalletCreatorIsPaid() public {
        TipWithMemo jar = new TipWithMemo();
        BookkeepingCreator wallet = new BookkeepingCreator();
        vm.deal(fan, 5 ether);

        vm.prank(fan);
        jar.tip{value: 2 ether}(payable(address(wallet)), "for the smart wallet");

        assertEq(address(wallet).balance, 2 ether);
        assertEq(wallet.tipsSeen(), 1);
        assertEq(wallet.totalSeen(), 2 ether);
        assertEq(jar.receivedBy(address(wallet)), 2 ether);
        assertEq(address(jar).balance, 0);
    }

    function testHiddenFailedTipRecordsNothingAndRefundsFan() public {
        TipWithMemo jar = new TipWithMemo();
        RejectingCreatorH rejecting = new RejectingCreatorH();
        vm.deal(fan, 5 ether);

        vm.prank(fan);
        vm.expectRevert(TipWithMemo.TransferFailed.selector);
        jar.tip{value: 1 ether}(payable(address(rejecting)), "hi");

        assertEq(jar.receivedBy(address(rejecting)), 0);
        assertEq(fan.balance, 5 ether);
    }

    function testHiddenZeroTipCheckedBeforeCreator() public {
        TipWithMemo jar = new TipWithMemo();
        vm.expectRevert(TipWithMemo.ZeroTip.selector);
        jar.tip(payable(address(0)), "");
    }

    function testHiddenTotalsAreTrackedPerCreator() public {
        TipWithMemo jar = new TipWithMemo();
        address payable a = payable(address(0xAAA1));
        address payable b = payable(address(0xBBB2));
        jar.tip{value: 1 ether}(a, "a1");
        jar.tip{value: 2 ether}(b, "b1");
        jar.tip{value: 3 ether}(a, "a2");
        assertEq(jar.receivedBy(a), 4 ether);
        assertEq(jar.receivedBy(b), 2 ether);
        assertEq(a.balance, 4 ether);
        assertEq(b.balance, 2 ether);
    }
}
