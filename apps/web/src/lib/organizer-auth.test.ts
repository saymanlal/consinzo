import { describe, expect, it, vi } from "vitest";
import { GET as organizerOverviewGet } from "@/app/api/v1/organizer/overview/route";
import { PATCH as contestPatch } from "@/app/api/v1/contests/[slug]/route";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    getAll: () => [],
    set: () => {},
  }),
}));

describe("Organizer authorization boundaries", () => {
  it("rejects unauthenticated requests to /api/v1/organizer/overview", async () => {
    const res = await organizerOverviewGet();
    expect(res.status).toBe(401);
  });

  it("rejects unauthenticated PATCH requests to /api/v1/contests/[slug]", async () => {
    const req = new Request("http://localhost/api/v1/contests/evm-security-sprint-01", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "paused" }),
    });
    const res = await contestPatch(req, {
      params: Promise.resolve({ slug: "evm-security-sprint-01" }),
    });
    expect(res.status).toBe(401);
  });
});
