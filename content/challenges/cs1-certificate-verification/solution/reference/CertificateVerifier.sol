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

    modifier onlyIssuer() {
        require(msg.sender == issuer, "Not issuer");
        _;
    }

    function issueCertificate(bytes32 certId, string calldata recipientName, string calldata courseTitle) external onlyIssuer {
        require(certId != bytes32(0), "Zero certId");
        require(bytes(recipientName).length > 0 && bytes(courseTitle).length > 0, "Empty field");
        require(certs[certId].issuedAt == 0, "Already issued");
        certs[certId] = Certificate({
            recipientName: recipientName,
            courseTitle: courseTitle,
            issuedAt: block.timestamp,
            revoked: false
        });
    }

    function revokeCertificate(bytes32 certId) external onlyIssuer {
        require(certs[certId].issuedAt != 0 && !certs[certId].revoked, "Cannot revoke");
        certs[certId].revoked = true;
    }

    function verifyCertificate(bytes32 certId) external view returns (bool valid, string memory recipientName, string memory courseTitle) {
        Certificate memory c = certs[certId];
        bool ok = c.issuedAt > 0 && !c.revoked;
        return (ok, c.recipientName, c.courseTitle);
    }
}
