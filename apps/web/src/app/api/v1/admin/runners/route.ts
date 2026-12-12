import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/admin/session";
import {
  getRunnerHealthMetrics,
  updateRunnerControls,
} from "@/lib/admin/submissions-runners";
import { handleApiError } from "@/lib/http";

const ControlsSchema = z.object({
  killSwitches: z.record(z.boolean()).optional(),
  rateLimits: z
    .object({
      guestRunsPerHour: z.number().int().min(0).max(5000).optional(),
      accountRunsPerHour: z.number().int().min(1).max(10000).optional(),
      submissionRunsPerHour: z.number().int().min(1).max(5000).optional(),
    })
    .optional(),
});

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "runners:read");
    const health = await getRunnerHealthMetrics();
    return NextResponse.json(health, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "runners:control");
    const body = ControlsSchema.parse(await req.json().catch(() => null));
    const updated = await updateRunnerControls({
      actorId: ctx.user.id,
      killSwitches: body.killSwitches,
      rateLimits: body.rateLimits,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, ...updated });
  } catch (err) {
    return handleApiError(err);
  }
}
