import { NextResponse } from "next/server";
import { z } from "zod";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { getSessionIdentity } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";

const EventSchema = z.object({
  eventName: z.enum(["visit", "guest_run"]),
  sessionId: z.string().max(120).optional(),
  utmSource: z.string().max(120).optional(),
  utmMedium: z.string().max(120).optional(),
  utmCampaign: z.string().max(120).optional(),
  referrer: z.string().max(300).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    await enforceRateLimitGlobal(`analytics:${ip}`, 60, 60_000, "analytics events");
    const body = EventSchema.parse(await req.json().catch(() => null));
    const identity = await getSessionIdentity().catch(() => null);
    await trackAnalyticsEvent({
      eventName: body.eventName,
      userId: identity?.id,
      sessionId: body.sessionId,
      utmSource: body.utmSource,
      utmMedium: body.utmMedium,
      utmCampaign: body.utmCampaign,
      referrer: body.referrer,
      metadata: body.metadata,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
