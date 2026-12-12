import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminOverviewAnalytics } from "@/lib/admin/overview";
import { requireAdminPermission } from "@/lib/admin/session";
import { listPublishedChallenges } from "@/lib/challenges";
import { getAdminStatsSnapshot, reviewAuditReport } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

const ReviewActionSchema = z.object({
  reportId: z.string().uuid(),
  decision: z.enum(["accepted", "needs_revision"]),
  feedback: z.string().min(5).max(1000),
});

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "overview:read");
    const url = new URL(req.url);
    const from = url?.searchParams.get("from") ?? undefined;
    const to = url?.searchParams.get("to") ?? undefined;
    const compare = url?.searchParams.get("compare") === "1";

    const [snapshot, analytics] = await Promise.all([
      getAdminStatsSnapshot(),
      getAdminOverviewAnalytics({ from, to, compare }),
    ]);
    const challenges = listPublishedChallenges();
    return NextResponse.json(
      {
        stats: {
          registeredUsers: snapshot.registeredUsers,
          publishedChallenges: challenges.length,
          totalSubmissions: snapshot.totalSubmissions,
          pendingAuditReports: snapshot.pendingAuditReports,
        },
        analytics,
        recentSubmissions: snapshot.recentSubmissions,
        auditReports: snapshot.auditReports,
        auditLogs: snapshot.auditLogs,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "users:moderate");
    const body = ReviewActionSchema.parse(await req.json());
    const report = await reviewAuditReport({
      reportId: body.reportId,
      reviewerId: ctx.user.id,
      decision: body.decision,
      feedback: body.feedback,
    });
    if (!report) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Audit report not found." } },
        { status: 404 }
      );
    }
    return NextResponse.json({ report });
  } catch (err) {
    return handleApiError(err);
  }
}
