import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import Link from "@/i18n/link";
import { getSessionUser } from "@/lib/auth";
import { ORGANIZER_ROLES, getOrganizerOverview } from "@/lib/organizer/events";
import { pageMetadata } from "@/lib/site";
import { OrganizerDashboard } from "@/components/organizer/organizer-dashboard";

export const metadata: Metadata = pageMetadata({
  title: "Organizer Dashboard",
  description:
    "Create and run contests, hackathons, workshops and meetups: registrations, check-in, schedules, prizes and announcements.",
  path: "/organizer",
  noIndex: true,
});

// The page depends on who is signed in, so it must never be prebuilt or cached.
export const dynamic = "force-dynamic";

export default async function OrganizerPage() {
  const user = await getSessionUser();
  const allowed = Boolean(user?.roles.some((role) => ORGANIZER_ROLES.includes(role)));

  if (!user || !allowed) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
            <ShieldAlert className="h-5 w-5" />
            Organiser access needed
          </div>
          <p className="text-sm text-zinc-600">
            {user
              ? "This account is not an organiser account. Sign in with an organiser account, or ask a platform admin to give you the organiser role."
              : "Sign in with an organiser account to manage events."}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/organizer/login"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Organiser sign in
            </Link>
            <Link href="/competitions" className="text-sm text-zinc-600 hover:underline">
              Back to competitions
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // The first paint already has the data: no loading state and no extra request.
  const overview = await getOrganizerOverview(user);
  return <OrganizerDashboard initialOverview={overview} />;
}
