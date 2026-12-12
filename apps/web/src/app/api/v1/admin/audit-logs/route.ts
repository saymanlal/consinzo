import { NextResponse } from "next/server";
import { listAdminAuditLogs } from "@/lib/admin/audit";
import { requireAdminPermission } from "@/lib/admin/session";
import { handleApiError } from "@/lib/http";

export async function GET(req: Request) {
  try {
    await requireAdminPermission(req, "audit:read");
    const url = new URL(req.url);
    const result = await listAdminAuditLogs({
      q: url.searchParams.get("q") ?? undefined,
      action: url.searchParams.get("action") ?? undefined,
      targetType: url.searchParams.get("targetType") ?? undefined,
      actorId: url.searchParams.get("actorId") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      page: Number(url.searchParams.get("page") ?? "1") || 1,
      pageSize: Number(url.searchParams.get("pageSize") ?? "25") || 25,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleApiError(err);
  }
}
