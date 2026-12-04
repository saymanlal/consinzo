// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract CertificateVerifier {
    struct Certificate {
        string recipientName;
        string courseTitle;
        uint256 issuedAt;
        bool revoked;
    }

    address public issuer;
    mapping(bytes32 => Certificate) private certs;

    constructor() {
        issuer = msg.sender;
    }

    function issueCertificate(bytes32 certId, string calldata recipientName, string calldata courseTitle) external {
        // TODO: issuer only, unique certId, non-empty strings
        revert("NOT_IMPLEMENTED");
    }

    function revokeCertificate(bytes32 certId) external {
        // TODO: issuer only, mark revoked = true
        revert("NOT_IMPLEMENTED");
    }

    function verifyCertificate(bytes32 certId) external view returns (bool valid, string memory recipientName, string memory courseTitle) {
        // TODO: return (issuedAt > 0 && !revoked, name, title)
        return (false, "", "");
    }
}
