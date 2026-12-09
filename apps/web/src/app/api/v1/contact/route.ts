import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { saveInboxMessage } from "@/lib/inbox";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";

const ContactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  topic: z.enum(["general", "support", "partnership", "security", "press", "organizer_access"]),
  message: z.string().trim().min(10).max(4000),
  // Honeypot: real visitors never see or fill this field.
  company: z.string().max(0).optional(),
});

/** Contact messages and organizer access requests. They go to the team inbox at /admin. */
export async function POST(req: Request) {
  try {
    await enforceRateLimitGlobal(`contact:${getClientIp(req)}`, 5, 60 * 60 * 1000, "messages");
    const raw = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (raw && typeof raw.company === "string" && raw.company.length > 0) {
      // Pretend success so bots get no signal.
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    const body = ContactSchema.parse(raw);
    const viewer = await getSessionUser().catch(() => null);

    await saveInboxMessage({
      name: body.name,
      email: body.email,
      topic: body.topic,
      message: body.message,
      userId: viewer?.id,
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
