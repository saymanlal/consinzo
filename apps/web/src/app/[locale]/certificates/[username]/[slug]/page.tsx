import Link from "@/i18n/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCourseCertificate } from "@/lib/academy-progress";
import { findUserByUsername } from "@/lib/data-adapter";

export const dynamic = "force-dynamic";

type Params = Promise<{ username: string; slug: string }>;

/**
 * Legacy route: redirects verified holders cleanly to their canonical Credential URL (`/credentials/CZ-...`)
 * so usernames and course slugs are not exposed as the certificate URL.
 */
export default async function LegacyCertificateRedirectPage({ params }: { params: Params }) {
  const { username, slug } = await params;
  const user = await findUserByUsername(username);
  const cert = user ? await getCourseCertificate(user, slug) : null;

  if (cert) {
    redirect(`/credentials/${cert.certificateId}`);
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <ShieldAlert className="mx-auto h-8 w-8 text-zinc-400" />
      <h1 className="mt-4 text-xl font-semibold text-zinc-950">No credential found</h1>
      <p className="mt-2 text-sm text-zinc-600">
        No verified CONSINZO credential was found for this course yet. Complete every lesson in
        a course to unlock your No Code credential, or pass coding challenges too for full mastery.
      </p>
      <Link href="/academy" className="cz-mini cz-mini-solid mt-6">
        Browse courses
      </Link>
    </div>
  );
}
