// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/CertificateVerifier.sol";

contract CertificateVerifierHiddenTest is Test {
    function testHiddenNonIssuerBlocked() public {
        CertificateVerifier cv = new CertificateVerifier();
        bytes32 id = keccak256("FAKE");
        vm.prank(address(0xBAD));
        vm.expectRevert();
        cv.issueCertificate(id, "Fraud", "Solid");
        (bool ok, , ) = cv.verifyCertificate(id);
        assertFalse(ok);
    }
}
