import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRole } from "@/lib/auth";
import {
  getContestIntegrityReport,
  reviewContestPlagiarismFlag,
  runContestIntegrityScan,
} from "@/lib/contest-fairness";
import { writeAuditLog } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

const IntegrityActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("scan"),
  }),
  z.object({
    action: z.literal("review"),
    flagId: z.string().min(1),
    decision: z.enum(["confirmed_plagiarism", "dismissed_false_positive"]),
    disqualifyTarget: z.enum(["later_submitter", "both", "none"]).optional(),
    note: z.string().max(400).optional(),
  }),
]);

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireAdminRole([
      "competition_organizer",
      "platform_admin",
      "super_admin",
    ]);
    const { slug } = await context.params;
    const isPlatformAdmin =
      user.roles.includes("platform_admin") || user.roles.includes("super_admin");
    const report = await getContestIntegrityReport(slug, user.id, isPlatformAdmin);
    return NextResponse.json({ report }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireAdminRole([
      "competition_organizer",
      "platform_admin",
      "super_admin",
    ]);
    const { slug } = await context.params;
    const body = IntegrityActionSchema.parse(await req.json());
    const isPlatformAdmin =
      user.roles.includes("platform_admin") || user.roles.includes("super_admin");

    if (body.action === "scan") {
      const report = await runContestIntegrityScan(slug, user.id, isPlatformAdmin);
      await writeAuditLog({
        actorId: user.id,
        action: "contest.integrity_scanned",
        targetType: "contest",
        targetId: slug,
        metadata: { flaggedCount: report.flaggedCount, pendingCount: report.pendingCount },
      });
      return NextResponse.json({ report });
    }

    const report = await reviewContestPlagiarismFlag({
      contestSlug: slug,
      flagId: body.flagId,
      actorId: user.id,
      isPlatformAdmin,
      decision: body.decision,
      disqualifyTarget: body.disqualifyTarget,
      note: body.note,
    });
    await writeAuditLog({
      actorId: user.id,
      action: "contest.integrity_reviewed",
      targetType: "contest",
      targetId: slug,
      metadata: {
        flagId: body.flagId,
        decision: body.decision,
        disqualifyTarget: body.disqualifyTarget ?? "later_submitter",
      },
    });
    return NextResponse.json({ report });
  } catch (err) {
    return handleApiError(err);
  }
}
