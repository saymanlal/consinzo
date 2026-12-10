import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRole } from "@/lib/auth";
import { updateContestRecord } from "@/lib/data-adapter";
import { handleApiError } from "@/lib/http";

const UpdateContestSchema = z.object({
  status: z.enum(["draft", "published", "paused", "cancelled", "archived"]).optional(),
  title: z.string().min(4).max(120).optional(),
  description: z.string().min(10).max(2000).optional(),
  visibility: z.enum(["public", "private"]).optional(),
  rules: z.string().max(4000).optional(),
  fairPlay: z
    .object({
      plagiarismCheckEnabled: z.boolean().optional(),
      similarityThreshold: z.number().int().min(50).max(99).optional(),
      lockSolutionsDuringContest: z.boolean().optional(),
      blockCopyPaste: z.boolean().optional(),
      freezeMinutesBeforeEnd: z.number().int().min(0).max(720).optional(),
    })
    .optional(),
  announcement: z
    .object({
      title: z.string().min(3).max(120),
      body: z.string().min(5).max(2000),
    })
    .optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requireAdminRole([
      "competition_organizer",
      "platform_admin",
      "super_admin",
    ]);
    const { slug } = await params;
    const patch = UpdateContestSchema.parse(await req.json());
    const isPlatformAdmin =
      user.roles.includes("platform_admin") || user.roles.includes("super_admin");
    const contest = await updateContestRecord(slug, user.id, isPlatformAdmin, patch);
    return NextResponse.json({ contest });
  } catch (err) {
    return handleApiError(err);
  }
}
