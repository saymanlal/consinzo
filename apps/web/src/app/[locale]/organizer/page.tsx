import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { OrganizerDashboard } from "@/components/organizer-dashboard";

export const metadata: Metadata = pageMetadata({
  title: "Organizer Dashboard",
  description: "Competition creation wizard, team oversight, announcements, and audit history for verified organizers.",
  path: "/organizer",
  noIndex: true,
});

export default function OrganizerPage() {
  return <OrganizerDashboard />;
}
