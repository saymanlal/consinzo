// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/TipWithMemo.sol";

contract RejectingCreator {
    receive() external payable {
        revert("NO_TIPS_PLEASE");
    }
}

contract TipWithMemoTest is Test {
    TipWithMemo internal jar;
    address internal fan = address(0xFA11);
    address payable internal creator = payable(address(0xC4EA70));

    function setUp() public {
        jar = new TipWithMemo();
        vm.deal(fan, 10 ether);
    }

    function testCreatorReceivesFullTipAndContractKeepsNothing() public {
        uint256 creatorBefore = creator.balance;
        uint256 fanBefore = fan.balance;

        vm.prank(fan);
        jar.tip{value: 0.01 ether}(creator, "gm");

        assertEq(creator.balance, creatorBefore + 0.01 ether);
        assertEq(fan.balance, fanBefore - 0.01 ether);
        assertEq(address(jar).balance, 0);
    }

    function testReceivedByAccumulates() public {
        vm.prank(fan);
        jar.tip{value: 0.01 ether}(creator, "first");
        vm.prank(fan);
        jar.tip{value: 0.02 ether}(creator, "second");
        jar.tip{value: 1 ether}(creator, "from the test contract");

        assertEq(jar.receivedBy(creator), 1.03 ether);
        assertEq(jar.receivedBy(fan), 0);
    }

    function testTippedEventSignature() public {
        assertEq(
            TipWithMemo.Tipped.selector,
            keccak256("Tipped(address,address,uint256,string)")
        );
        // A tip with a long memo must still succeed and be recorded.
        vm.prank(fan);
        jar.tip{value: 3 wei}(creator, "thanks for the thread about OP Stack fault proofs!");
        assertEq(jar.receivedBy(creator), 3);
    }

    function testZeroTipAndZeroCreatorRevert() public {
        vm.prank(fan);
        vm.expectRevert(TipWithMemo.ZeroTip.selector);
        jar.tip{value: 0}(creator, "nothing");

        vm.prank(fan);
        vm.expectRevert(TipWithMemo.InvalidCreator.selector);
        jar.tip{value: 1 ether}(payable(address(0)), "burn");

        assertEq(fan.balance, 10 ether);
        assertEq(jar.receivedBy(address(0)), 0);
    }

    function testRejectingCreatorCausesTransferFailed() public {
        RejectingCreator rejecting = new RejectingCreator();

        vm.prank(fan);
        vm.expectRevert(TipWithMemo.TransferFailed.selector);
        jar.tip{value: 1 ether}(payable(address(rejecting)), "hi");

        assertEq(address(rejecting).balance, 0);
        assertEq(address(jar).balance, 0);
    }
}
