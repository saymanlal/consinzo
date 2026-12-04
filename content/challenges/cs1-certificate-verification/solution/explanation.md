# Solution Walkthrough: Certificate Verification

The reference implementation in `src/CertificateVerifier.sol` enforces explicit input validation, preserves deterministic state invariants, and passes both public functional assertions and hidden edge-case/security checks under `solc 0.8.28`.

1. Check `cert.issuedAt > 0 && !cert.revoked` in `verifyCertificate(bytes32 certId)`.
