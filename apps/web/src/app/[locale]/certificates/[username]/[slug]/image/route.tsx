import { getCourseCertificate } from "@/lib/academy-progress";
import { renderCertificatePng } from "@/lib/certificate-image";
import { findUserByUsername } from "@/lib/data-adapter";

export const dynamic = "force-dynamic";

/** Legacy PNG image endpoint backed by the themed credential PNG renderer. */
export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string; slug: string }> }
) {
  const { username, slug } = await context.params;
  const user = await findUserByUsername(username);
  const cert = user ? await getCourseCertificate(user, slug) : null;
  if (!cert) return new Response("Certificate not found", { status: 404 });
  return renderCertificatePng(cert);
}
