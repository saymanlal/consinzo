import { ImageResponse } from "next/og";
import { BRAND_MARK_PATH } from "@/components/brand-mark-path";
import { getCourseCertificate } from "@/lib/academy-progress";
import { findUserByUsername } from "@/lib/data-adapter";

export const dynamic = "force-dynamic";

/** The certificate as a PNG, for downloading or attaching to a post. */
export async function GET(
  _req: Request,
  context: { params: Promise<{ username: string; slug: string }> }
) {
  const { username, slug } = await context.params;
  const user = await findUserByUsername(username);
  const cert = user ? await getCourseCertificate(user, slug) : null;
  if (!cert) return new Response("Certificate not found", { status: 404 });

  const date = new Date(cert.completedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#f8f7f4",
          padding: 36,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            border: "2px solid #18181b",
            padding: "52px 72px",
            background: "#ffffff",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <svg width="40" height="40" viewBox="0 0 512 512">
                <path d={BRAND_MARK_PATH} fill="#18181b" />
              </svg>
              <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#18181b" }}>
                CONSINZO
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                border: "1.5px solid #15803d",
                color: "#15803d",
                padding: "8px 18px",
                fontSize: 18,
                fontWeight: 600,
                letterSpacing: 2,
              }}
            >
              {cert.completionMode === "no_code" ? "VERIFIED · NO CODE" : "VERIFIED"}
            </div>
          </div>

          <div style={{ marginTop: 56, fontSize: 20, letterSpacing: 6, color: "#71717a" }}>
            CERTIFICATE OF COMPLETION
          </div>
          <div style={{ marginTop: 26, fontSize: 22, color: "#52525b" }}>This certifies that</div>
          <div style={{ marginTop: 10, fontSize: 64, fontWeight: 700, color: "#09090b" }}>
            {cert.displayName}
          </div>
          <div style={{ marginTop: 18, fontSize: 22, color: "#52525b" }}>
            {cert.completionMode === "no_code"
              ? "has completed every module and lesson (No Code track) of"
              : "has completed every lesson and practice challenge of"}
          </div>
          <div style={{ marginTop: 10, fontSize: 40, fontWeight: 600, color: "#18181b" }}>
            {cert.courseTitle}
          </div>

          <div
            style={{
              marginTop: "auto",
              display: "flex",
              justifyContent: "space-between",
              borderTop: "1px solid #d4d4d8",
              paddingTop: 22,
              fontSize: 18,
              color: "#52525b",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ color: "#a1a1aa", fontSize: 14, letterSpacing: 2 }}>COMPLETED</div>
              <div style={{ marginTop: 4, color: "#18181b" }}>{date}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ color: "#a1a1aa", fontSize: 14, letterSpacing: 2 }}>COURSE WORK</div>
              <div style={{ marginTop: 4, color: "#18181b" }}>
                {cert.completionMode === "no_code"
                  ? cert.challenges > 0
                    ? `${cert.lessons} lessons · No Code (${cert.challengesPassed}/${cert.challenges} coding)`
                    : `${cert.lessons} lessons · No Code`
                  : `${cert.lessons} lessons · ${cert.challenges} ${cert.challenges === 1 ? "challenge" : "challenges"}`}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ color: "#a1a1aa", fontSize: 14, letterSpacing: 2 }}>CERTIFICATE NO.</div>
              <div style={{ marginTop: 4, color: "#18181b" }}>{cert.certificateId}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1600, height: 1130 }
  );
}
