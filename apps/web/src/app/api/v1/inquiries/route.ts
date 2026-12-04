import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminRole } from "@/lib/auth";
import { createCommercialInquiry, listCommercialInquiries } from "@/lib/company-adapter";
import { handleApiError } from "@/lib/http";
import { enforceRateLimitGlobal, getClientIp } from "@/lib/rate-limit";

const InquirySchema = z.object({
  inquiryType: z.enum([
    "enterprise",
    "institutional",
    "ecosystem_partnership",
    "talent",
    "demo",
    "research",
  ]),
  organizationName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  roleTitle: z.string().trim().max(80).optional(),
  ecosystemFocus: z.string().trim().max(120).optional(),
  teamSize: z.string().trim().max(40).optional(),
  message: z.string().trim().min(10).max(4000),
  websiteHoneypot: z.string().max(0).optional(),
});

export async function GET() {
  try {
    await requireAdminRole(["platform_admin", "super_admin"]);
    const inquiries = await listCommercialInquiries();
    return NextResponse.json({ inquiries });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await enforceRateLimitGlobal(`inquiries:${getClientIp(req)}`, 8, 60 * 60 * 1000, "inquiries");
    const raw = (await req.json()) as Record<string, unknown>;
    if (typeof raw.websiteHoneypot === "string" && raw.websiteHoneypot.length > 0) {
      return NextResponse.json({ ok: true }, { status: 201 });
    }
    const body = InquirySchema.parse(raw);
    const inquiry = await createCommercialInquiry({
      inquiryType: body.inquiryType,
      organizationName: body.organizationName,
      contactName: body.contactName,
      email: body.email.toLowerCase(),
      roleTitle: body.roleTitle,
      ecosystemFocus: body.ecosystemFocus,
      teamSize: body.teamSize,
      message: body.message,
    });
    return NextResponse.json(
      { ok: true, id: inquiry.id, deduplicated: Boolean(inquiry.deduplicated) },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
