import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { handleApiError } from "@/lib/http";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";

const FeedbackSchema = z.object({
  kind: z.enum(["bug", "idea", "praise"]),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(10).max(3500),
  page: z.string().trim().max(200).optional(),
  email: z.union([z.string().trim().email().max(160), z.literal("")]).optional(),
  // Honeypot: real visitors never see or fill this field.
  company: z.string().max(0).optional(),
});

const KIND_LABEL = { bug: "Bug report", idea: "Improvement idea", praise: "Praise" } as const;

/**
 * Bug reports, improvement ideas and a star rating from any visitor. Stored with the contact
 * messages (topic "support") so the team reads everything in one inbox.
 */
export async function POST(req: Request) {
  try {
    await enforceRateLimitGlobal(`feedback:${getClientIp(req)}`, 8, 60 * 60 * 1000, "reports");
    const raw = (await req.json()) as Record<string, unknown>;
    if (typeof raw.company === "string" && raw.company.length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    const body = FeedbackSchema.parse(raw);
    const viewer = await getSessionUser().catch(() => null);

    const header = [
      `[${KIND_LABEL[body.kind]}]`,
      `[Rating ${body.rating}/5]`,
      body.page ? `[Page ${body.page}]` : "",
    ]
      .filter(Boolean)
      .join(" ");
    const record = {
      id: crypto.randomUUID(),
      name: viewer?.username ?? "Visitor",
      email: (body.email || "not-provided@feedback.invalid").toLowerCase(),
      topic: "support",
      message: `${header}\n${body.message}`,
      createdAt: new Date().toISOString(),
    };

    const admin = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
    if (admin) {
      const { error } = await admin.from("contact_messages").insert({
        id: record.id,
        name: record.name,
        email: record.email,
        topic: record.topic,
        message: record.message,
      });
      if (error) throw new Error(`contact_messages insert failed: ${error.message}`);
    } else {
      const db = readDb();
      db.contactMessages = [...(db.contactMessages ?? []), record].slice(-500);
      writeDb(db);
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
