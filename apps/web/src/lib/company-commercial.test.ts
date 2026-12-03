import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    getAll: () => [],
    set: () => {},
  }),
}));

beforeAll(() => {
  process.env.CONSINZO_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "consinzo-company-"));
  process.env.CONSINZO_AUTH_SECRET = "test-secret-for-company-suite-0123456789";
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
});

describe("Company & Commercial API", () => {
  it("lists configurable subscription plans via GET /api/v1/plans", async () => {
    const { GET } = await import("@/app/api/v1/plans/route");
    const res = await GET();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { plans: Array<{ slug: string; tier: string }> };
    expect(json.plans.map((p) => p.slug)).toEqual([
      "community",
      "professional",
      "teams",
      "enterprise",
      "institutional",
    ]);
  });

  it("validates and persists commercial inquiries via POST /api/v1/inquiries", async () => {
    const { POST } = await import("@/app/api/v1/inquiries/route");
    const res = await POST(
      new Request("http://localhost/api/v1/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inquiryType: "enterprise",
          organizationName: "Example Protocol Labs",
          contactName: "Alex Rivera",
          email: "alex@exampleprotocol.org",
          roleTitle: "VP Engineering",
          ecosystemFocus: "Ethereum + Solana",
          teamSize: "10-50",
          message: "Looking to run private Solidity and security assessments for 15 candidates.",
        }),
      })
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { ok: boolean; id: string };
    expect(json.ok).toBe(true);
    expect(typeof json.id).toBe("string");
  });

  it("enforces admin authorization on GET /api/v1/inquiries and /api/v1/founder/overview", async () => {
    const { GET: getInquiries } = await import("@/app/api/v1/inquiries/route");
    const { GET: getFounder, POST: postFounder } = await import(
      "@/app/api/v1/founder/overview/route"
    );

    expect((await getInquiries()).status).toBe(401);
    expect((await getFounder()).status).toBe(401);
    const postRes = await postFounder(
      new Request("http://localhost/api/v1/founder/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "prospect", organizationName: "Test", category: "startup" }),
      })
    );
    expect(postRes.status).toBe(401);
  });
});
