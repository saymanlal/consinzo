import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRole } from "@/lib/auth";
import { createContestRecord, listContestsWithCounts, writeAuditLog } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

const CreateContestSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(4).max(120),
  description: z.string().min(10).max(2000),
  contestType: z.enum(["coding", "security", "university", "sponsored"]),
  visibility: z.enum(["public", "private"]).default("public"),
  status: z.enum(["draft", "published"]).default("published"),
  organizationName: z.string().min(2).max(100).optional(),
  timezone: z.string().min(2).max(60).optional(),
  minTeamSize: z.number().int().min(1).max(10).optional(),
  maxTeamSize: z.number().int().min(1).max(20).optional(),
  eligibility: z.string().max(500).optional(),
  rules: z.string().max(4000).optional(),
  scoringMethod: z.enum(["points", "icpc-penalty"]).optional(),
  fairPlay: z
    .object({
      plagiarismCheckEnabled: z.boolean().default(true),
      similarityThreshold: z.number().int().min(50).max(99).default(78),
      lockSolutionsDuringContest: z.boolean().default(true),
      blockCopyPaste: z.boolean().default(true),
      freezeMinutesBeforeEnd: z.number().int().min(0).max(720).optional(),
    })
    .optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  challengeSlugs: z.array(z.string()).min(1),
});

export async function GET() {
  const contests = await listContestsWithCounts();
  return NextResponse.json({ contests });
}

export async function POST(req: Request) {
  try {
    const organizer = await requireAdminRole([
      "competition_organizer",
      "platform_admin",
      "super_admin",
    ]);
    const body = CreateContestSchema.parse(await req.json());
    const contest = await createContestRecord({
      ...body,
      organizerId: organizer.id,
      registeredUserIds: [],
      announcements: [],
    });
    await writeAuditLog({
      actorId: organizer.id,
      action: "contest.created",
      targetType: "contest",
      targetId: contest.slug,
      metadata: { status: body.status, challengeCount: body.challengeSlugs.length },
    });
    return NextResponse.json({ contest }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
