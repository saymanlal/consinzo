import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { saveInboxMessage } from "@/lib/inbox";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";

const FeedbackSchema = z.object({
  kind: z.enum(["bug", "idea", "praise"]),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(10).max(3500),
  page: z.string().trim().max(200).optional(),
  email: z.union([z.string().trim().email().max(160), z.literal("")]).optional(),
  // Honeypot: real visitors never see or fill this field.
  company: z.string().max(0).optional(),
});

/**
 * Bug reports, improvement ideas and a star rating from any visitor. They go to the team
 * inbox, which admins read at /admin.
 */
export async function POST(req: Request) {
  try {
    await enforceRateLimitGlobal(`feedback:${getClientIp(req)}`, 8, 60 * 60 * 1000, "reports");
    const raw = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (raw && typeof raw.company === "string" && raw.company.length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    const body = FeedbackSchema.parse(raw);
    const viewer = await getSessionUser().catch(() => null);

    await saveInboxMessage({
      name: viewer?.username ?? "Visitor",
      // Only the address typed into the form: the field is optional and says so.
      email: body.email || "",
      topic: body.kind,
      message: body.message,
      rating: body.rating,
      page: body.page || undefined,
      userId: viewer?.id,
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
