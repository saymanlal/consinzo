# CONSINZO — Security Architecture

## Platform Security Controls (Implemented)
- **Authentication:** Supabase Auth (email/password, OAuth/OTP behind env flags) + EIP-4361 Sign-In with Ethereum (SIWE) with single-use nonces.
- **Session Signing:** HMAC-SHA256 signed session cookies using `CONSINZO_AUTH_SECRET` (no hardcoded forgeable fallback in production).
- **Authorization:** Server-side role enforcement (`requireAdminRole`, organizer ownership checks) and Supabase Row Level Security (`0002_rls_policies.sql`, `0004_organizer_competition_fields.sql`).
- **Rate Limiting & Headers:** In-memory rate limits on auth and execution endpoints; HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- **Browser Wallet Vault:** Client-side AES-GCM encryption of recovery phrases; private keys/mnemonics are never sent to or stored by the server.

## Security Arena Vertical
- 54+ security missions across reentrancy, access control, oracle manipulation, signature replay, upgradeability, and NEAR predecessor/signer confusion.
- Responsible audit report submission API (`/api/v1/security/audit-reports`) with private-by-default handling.
