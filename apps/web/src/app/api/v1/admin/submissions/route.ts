import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin/session";
import {
  listAdminSubmissions,
  regradeSubmissionByAdmin,
} from "@/lib/admin/submissions-runners";
import { handleApiError } from "@/lib/http";

const RegradeSchema = z.object({
  submissionId: z.string().min(1),
});

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "submissions:read");
    const url = new URL(req.url);
    const result = await listAdminSubmissions({
      q: url.searchParams.get("q") ?? undefined,
      challengeSlug: url.searchParams.get("challengeSlug") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      page: Number(url.searchParams.get("page") ?? "1") || 1,
      pageSize: Number(url.searchParams.get("pageSize") ?? "25") || 25,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "submissions:regrade");
    const body = RegradeSchema.parse(await req.json().catch(() => null));
    const res = await regradeSubmissionByAdmin({
      actorId: ctx.user.id,
      submissionId: body.submissionId,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json(res);
  } catch (err) {
    return handleApiError(err);
  }
}
