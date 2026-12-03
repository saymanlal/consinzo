import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth";
import { listAuditLogs, listContestsWithCounts } from "@/lib/data-adapter";
import { listPublishedChallenges } from "@/lib/challenges";
import { handleApiError } from "@/lib/http";

export async function GET() {
  try {
    const user = await requireAdminRole([
      "competition_organizer",
      "platform_admin",
      "super_admin",
    ]);
    const allContests = await listContestsWithCounts();
    const isPlatformAdmin =
      user.roles.includes("platform_admin") || user.roles.includes("super_admin");
    const contests = isPlatformAdmin
      ? allContests
      : allContests.filter((c) => c.organizerId === user.id);

    const auditLogs = (await listAuditLogs()).filter(
      (log) => log.targetType === "contest" && (isPlatformAdmin || log.actorId === user.id)
    );

    const availableChallenges = listPublishedChallenges().map((c) => ({
      slug: c.slug,
      title: c.title,
      ecosystem: c.ecosystem,
      difficulty: c.difficulty,
      maxPoints: c.scoring.max_points,
    }));

    return NextResponse.json({
      organizer: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        roles: user.roles,
      },
      contests,
      auditLogs: auditLogs.slice(0, 30),
      availableChallenges,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
