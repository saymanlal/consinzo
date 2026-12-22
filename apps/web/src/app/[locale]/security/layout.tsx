import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

// The page itself is a client component, so its metadata lives in this layout.
export const metadata: Metadata = pageMetadata({
  title: "Security Arena — Exploit & Patch Engineering",
  description:
    "Hands-on smart-contract exploit reproduction and defense missions covering reentrancy, signature replay, oracle manipulation, and access control.",
  path: "/security",
  keywords: ["smart contract security", "Solidity exploit challenges", "Web3 audit training"],
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
