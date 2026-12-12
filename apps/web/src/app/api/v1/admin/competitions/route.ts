import { NextResponse } from "next/server";
import { z } from "zod";
import {
  correctLeaderboardScore,
  createOrVerifyOrganisation,
  listAdminCompetitionsConsole,
  manageCertificateAdmin,
  reviewPlagiarismFlagAdmin,
  updateCompetitionAdmin,
} from "@/lib/admin/competitions";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

const ActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("competition"),
    slug: z.string().min(1),
    action: z.enum([
      "approve",
      "reject",
      "end_early",
      "freeze_leaderboard",
      "unfreeze_leaderboard",
      "edit",
    ]),
    title: z.string().min(2).max(160).optional(),
    visibility: z.enum(["public", "private"]).optional(),
  }),
  z.object({
    type: z.literal("correct_score"),
    contestSlug: z.string().min(1),
    userId: z.string().min(1),
    newScore: z.number().int().min(0).max(1000000),
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    type: z.literal("plagiarism_review"),
    flagId: z.string().min(1),
    status: z.enum(["confirmed_plagiarism", "dismissed_false_positive"]),
    appealStatus: z.enum(["none", "pending", "accepted", "rejected"]).optional(),
    reviewerNotes: z.string().max(1000).optional(),
  }),
  z.object({
    type: z.literal("organisation"),
    mode: z.enum(["create", "verify"]),
    slug: z.string().regex(/^[a-z0-9-]{2,80}$/),
    name: z.string().min(2).max(160).optional(),
    contactEmail: z.string().email().optional(),
    verified: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("certificate"),
    mode: z.enum(["issue", "verify", "revoke"]),
    userId: z.string().optional(),
    title: z.string().min(2).max(160).optional(),
    courseOrContestSlug: z.string().max(120).optional(),
    certificateCode: z.string().max(60).optional(),
    reason: z.string().max(300).optional(),
  }),
]);

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "competitions:read");
    const data = await listAdminCompetitionsConsole();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminPermission(req, "competitions:read");
    const body = ActionSchema.parse(await req.json().catch(() => null));

    if (body.type === "competition") {
      const ctx = await requireAdminPermission(req, "competitions:manage");
      return NextResponse.json(
        await updateCompetitionAdmin({
          actorId: ctx.user.id,
          slug: body.slug,
          action: body.action,
          title: body.title,
          visibility: body.visibility,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        })
      );
    }

    if (body.type === "correct_score") {
      const ctx = await requireAdminPermission(req, "competitions:manage");
      return NextResponse.json(
        await correctLeaderboardScore({
          actorId: ctx.user.id,
          contestSlug: body.contestSlug,
          userId: body.userId,
          newScore: body.newScore,
          reason: body.reason,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        })
      );
    }

    if (body.type === "plagiarism_review") {
      const ctx = await requireAdminPermission(req, "competitions:manage");
      return NextResponse.json(
        await reviewPlagiarismFlagAdmin({
          actorId: ctx.user.id,
          flagId: body.flagId,
          status: body.status,
          appealStatus: body.appealStatus,
          reviewerNotes: body.reviewerNotes,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        })
      );
    }

    if (body.type === "organisation") {
      const ctx = await requireAdminPermission(req, "organizers:manage");
      return NextResponse.json(
        await createOrVerifyOrganisation({
          actorId: ctx.user.id,
          mode: body.mode,
          slug: body.slug,
          name: body.name,
          contactEmail: body.contactEmail,
          verified: body.verified,
          ipAddress: ctx.ipAddress,
          userAgent: ctx.userAgent,
        })
      );
    }

    const ctx = await requireAdminPermission(req, "certificates:manage");
    return NextResponse.json(
      await manageCertificateAdmin({
        actorId: ctx.user.id,
        mode: body.mode,
        userId: body.userId,
        title: body.title,
        courseOrContestSlug: body.courseOrContestSlug,
        certificateCode: body.certificateCode,
        reason: body.reason,
        ipAddress: ctx.ipAddress,
        userAgent: ctx.userAgent,
      })
    );
  } catch (err) {
    return handleApiError(err);
  }
}
