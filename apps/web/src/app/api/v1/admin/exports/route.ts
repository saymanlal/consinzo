import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createDataExportJob,
  DATASET_ALLOWED_COLUMNS,
  listDataExportJobs,
  PII_DATASETS,
} from "@/lib/admin/exports";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

const ExportRequestSchema = z.object({
  dataset: z.enum(["users", "submissions", "competitions", "certificates", "feedback", "audit_logs"]),
  format: z.enum(["csv", "xlsx", "json"]),
  columns: z.array(z.string()).optional(),
  reason: z.string().trim().min(3).max(300),
});

export async function GET(req: Request) {
  try {
    const ctx = await requireAdminPermission(req, "exports:non_pii");
    const jobs = await listDataExportJobs(ctx.user.id);
    return NextResponse.json(
      { jobs, allowedColumns: DATASET_ALLOWED_COLUMNS },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireAdminPermission(req, "exports:non_pii");
    const body = ExportRequestSchema.parse(await req.json().catch(() => null));
    const needsPii = PII_DATASETS.has(body.dataset);
    const ctx = await requireAdminPermission(
      req,
      needsPii ? "exports:pii" : "exports:non_pii",
      { requireElevated: true }
    );
    const job = await createDataExportJob({
      requesterId: ctx.user.id,
      dataset: body.dataset,
      format: body.format,
      columns: body.columns,
      reason: body.reason,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });
    return NextResponse.json({ ok: true, job }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
