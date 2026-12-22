import { notFound } from "next/navigation";

/**
 * Catches every path no other route matched, so an unknown URL renders the translated
 * `not-found.tsx` inside the locale layout instead of Next.js's bare default page.
 */
export default function CatchAllNotFound() {
  notFound();
}
