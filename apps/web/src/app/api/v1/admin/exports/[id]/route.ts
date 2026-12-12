import { NextResponse } from "next/server";
import { downloadDataExportJob } from "@/lib/admin/exports";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAdminPermission(req, "exports:non_pii");
    const { id } = await context.params;
    const token = new URL(req.url).searchParams.get("token") ?? "";
    const file = await downloadDataExportJob({
      jobId: id,
      token,
      requesterId: ctx.user.id,
      ipAddress: ctx.ipAddress,
      userAgent: ctx.userAgent,
    });

    const contentType =
      file.format === "csv"
        ? "text/csv; charset=utf-8"
        : file.format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/json; charset=utf-8";

    return new NextResponse(new Uint8Array(file.buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="consinzo-${file.dataset}.${file.format}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
