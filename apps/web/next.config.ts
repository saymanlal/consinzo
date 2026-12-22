import path from "node:path";
import type { NextConfig } from "next";

const monorepoRoot = path.resolve(__dirname, "../..");

const nextConfig: NextConfig = {
  transpilePackages: [
    "@consinzo/shared",
    "@consinzo/ecosystem-registry",
    "@consinzo/challenge-spec",
    "@consinzo/scoring",
    "@consinzo/execution-sdk",
    "@consinzo/validators",
    "@consinzo/ui",
    "@consinzo/editor",
    "@consinzo/runner-common",
    "@consinzo/runner-contract-sim",
    "@consinzo/runner-evm",
    "@consinzo/runner-near",
  ],
  serverExternalPackages: ["solc", "typescript"],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // The site asks users to sign wallet messages: it must never be framed by another origin.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "font-src 'self' data:",
              "connect-src 'self' https:",
              "frame-ancestors 'self'",
              "base-uri 'self'",
              "form-action 'self'",
              "object-src 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    "/[locale]/challenges": ["../../content/challenges/**/*"],
    "/[locale]/challenges/[slug]": ["../../content/challenges/**/*"],
    "/[locale]/workspace/[slug]": ["../../content/challenges/**/*"],
    "/api/v1/**": [
      "../../content/challenges/**/*",
      "../../node_modules/typescript/lib/lib.*.d.ts",
      "../../node_modules/.pnpm/typescript@*/node_modules/typescript/lib/lib.*.d.ts",
    ],
  },
};

export default nextConfig;
