import crypto from "node:crypto";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";

export type AnalyticsEventName =
  | "visit"
  | "guest_run"
  | "signup"
  | "first_submission"
  | "first_pass";

export async function trackAnalyticsEvent(input: {
  eventName: AnalyticsEventName;
  userId?: string;
  sessionId?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referrer?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase
      .from("analytics_events")
      .insert({
        event_name: input.eventName,
        user_id: input.userId ?? null,
        session_id: input.sessionId ?? null,
        utm_source: input.utmSource ?? null,
        utm_medium: input.utmMedium ?? null,
        utm_campaign: input.utmCampaign ?? null,
        referrer: input.referrer ?? null,
        metadata: input.metadata ?? {},
      })
      .then(() => undefined, () => undefined);
    return;
  }

  const db = readDb();
  db.analyticsEvents.unshift({
    id: crypto.randomUUID(),
    eventName: input.eventName,
    userId: input.userId,
    sessionId: input.sessionId,
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    utmCampaign: input.utmCampaign,
    referrer: input.referrer,
    metadata: input.metadata ?? {},
    createdAt: new Date().toISOString(),
  });
  if (db.analyticsEvents.length > 5000) {
    db.analyticsEvents = db.analyticsEvents.slice(0, 5000);
  }
  writeDb(db);
}
