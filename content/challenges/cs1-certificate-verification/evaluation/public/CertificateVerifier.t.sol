// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "forge-std/Test.sol";
import "../src/CertificateVerifier.sol";

contract CertificateVerifierTest is Test {
    function testIssueVerifyAndRevoke() public {
        CertificateVerifier cv = new CertificateVerifier();
        bytes32 id = keccak256("CERT-2026-001");
        cv.issueCertificate(id, "Ananya Sharma", "Complete Solidity 1");
        (bool valid, string memory n, string memory t) = cv.verifyCertificate(id);
        assertTrue(valid);
        assertEq(n, "Ananya Sharma");
        assertEq(t, "Complete Solidity 1");
        cv.revokeCertificate(id);
        (bool stillValid, , ) = cv.verifyCertificate(id);
        assertFalse(stillValid);
    }
}
