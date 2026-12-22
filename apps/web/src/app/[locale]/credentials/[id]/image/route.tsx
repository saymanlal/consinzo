import { getCertificateByCredentialId } from "@/lib/academy-progress";
import { renderCertificatePng } from "@/lib/certificate-image";

export const dynamic = "force-dynamic";

/** Renders the themed PNG export for a credential ID (`/credentials/CZ-.../image`). */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cert = await getCertificateByCredentialId(id);
  if (!cert) return new Response("Credential not found", { status: 404 });
  return renderCertificatePng(cert);
}

