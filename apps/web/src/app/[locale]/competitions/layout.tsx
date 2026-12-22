import type { Metadata } from "next";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/site";

// The page itself is a client component, so its metadata lives in this layout.
export const metadata: Metadata = pageMetadata({
  title: "Competitions & Fair-Play Contests",
  description:
    "Timed smart-contract and security competitions protected by Winnowing anti-plagiarism detection, proctored copy-paste guards, and ICPC/points server scoring.",
  path: "/competitions",
  keywords: ["smart contract hackathon", "Web3 coding competition", "anti-plagiarism contest"],
});

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
