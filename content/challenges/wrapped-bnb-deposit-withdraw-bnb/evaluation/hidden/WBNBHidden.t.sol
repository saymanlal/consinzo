// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;
import "forge-std/Test.sol";
import "../src/WBNB.sol";

/// Tries to withdraw a second time while the first payout is still in flight.
contract ReentrantWithdrawer {
    WBNB internal immutable wbnb;
    bool public reentrySucceeded;
    bool public reentryAttempted;

    constructor(WBNB _wbnb) {
        wbnb = _wbnb;
    }

    function depositAndWithdraw(uint256 amount) external payable {
        wbnb.deposit{value: msg.value}();
        wbnb.withdraw(amount);
    }

    receive() external payable {
        if (msg.sender == address(wbnb) && !reentryAttempted) {
            reentryAttempted = true;
            try wbnb.withdraw(msg.value) {
                reentrySucceeded = true;
            } catch {}
        }
    }
}

/// A contract that cannot receive BNB.
contract NoReceive {
    function wrap(WBNB w) external payable {
        w.deposit{value: msg.value}();
    }

    function unwrap(WBNB w, uint256 amount) external {
        w.withdraw(amount);
    }
}

contract WBNBHiddenTest is Test {
    WBNB internal wbnb;
    address internal alice = address(0xA11CE);
    address internal bob = address(0xB0B);

    function setUp() public {
        wbnb = new WBNB();
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function testHiddenTotalSupplyEqualsBNBHeld() public {
        assertEq(wbnb.totalSupply(), 0);

        vm.prank(alice);
        wbnb.deposit{value: 4 ether}();
        vm.prank(bob);
        (bool ok, ) = address(wbnb).call{value: 3 ether}("");
        assertTrue(ok);
        assertEq(wbnb.totalSupply(), 7 ether);
        assertEq(wbnb.totalSupply(), address(wbnb).balance);

        vm.prank(alice);
        wbnb.withdraw(2.5 ether);
        assertEq(wbnb.totalSupply(), 4.5 ether);
        assertEq(wbnb.totalSupply(), address(wbnb).balance);
        assertEq(wbnb.balanceOf(alice) + wbnb.balanceOf(bob), wbnb.totalSupply());
    }

    function testHiddenCannotWithdrawSomeoneElsesDeposit() public {
        vm.prank(alice);
        wbnb.deposit{value: 2 ether}();

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(WBNB.InsufficientBalance.selector, 0, 1 ether));
        wbnb.withdraw(1 ether);

        assertEq(wbnb.balanceOf(alice), 2 ether);
        assertEq(address(wbnb).balance, 2 ether);
    }

    function testHiddenReentrantWithdrawCannotPayTwice() public {
        vm.prank(alice);
        wbnb.deposit{value: 5 ether}();

        ReentrantWithdrawer attacker = new ReentrantWithdrawer(wbnb);
        attacker.depositAndWithdraw{value: 1 ether}(1 ether);

        assertTrue(attacker.reentryAttempted(), "attacker receive() should run");
        assertFalse(attacker.reentrySucceeded(), "second withdraw must fail");
        assertEq(address(attacker).balance, 1 ether);
        assertEq(wbnb.balanceOf(address(attacker)), 0);
        assertEq(address(wbnb).balance, 5 ether);
        assertEq(wbnb.balanceOf(alice), 5 ether);
    }

    function testHiddenFailedPayoutKeepsBalance() public {
        NoReceive holder = new NoReceive();
        holder.wrap{value: 1 ether}(wbnb);

        vm.expectRevert(abi.encodeWithSelector(WBNB.BNBTransferFailed.selector));
        holder.unwrap(wbnb, 1 ether);

        assertEq(wbnb.balanceOf(address(holder)), 1 ether);
        assertEq(address(wbnb).balance, 1 ether);
    }
}
