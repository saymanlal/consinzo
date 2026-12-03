"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Building2, Coins, Cpu, ExternalLink, Plus, ShieldAlert, Users } from "lucide-react";

interface FounderOverviewResponse {
  founder: { id: string; username: string; displayName: string };
  product: {
    registeredUsers: number;
    totalSubmissions: number;
    publishedChallenges: number;
    activeContests: number;
    verifiedEcosystems: number;
    pendingAuditReports: number;
  };
  inquiries: Array<{
    id: string;
    inquiryType: string;
    organizationName: string;
    contactName: string;
    email: string;
    status: string;
    createdAt: string;
  }>;
  fundingOpportunities: Array<{
    id: string;
    name: string;
    organization: string;
    officialUrl: string;
    category: string;
    amountRange: string;
    geographicEligibility: string;
    entityRequirements: string;
    status: string;
    dilutionStatus: string;
    lastVerifiedAt: string;
  }>;
  partnerships: Array<{
    id: string;
    ecosystemId: string;
    organizationName: string;
    status: string;
    proposalSummary: string;
  }>;
  salesProspects: Array<{
    id: string;
    organizationName: string;
    category: string;
    ecosystem?: string;
    stage: string;
    estimatedValueUsd?: number;
  }>;
}

const FIELD =
  "cz-focus w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-500";

export function FounderDashboard() {
  const queryClient = useQueryClient();
  const [showFundingForm, setShowFundingForm] = useState(false);
  const [showProspectForm, setShowProspectForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<FounderOverviewResponse>({
    queryKey: ["founder-overview"],
    queryFn: async () => {
      const res = await fetch("/api/v1/founder/overview");
      if (!res.ok) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.error?.message ?? `HTTP ${res.status}`);
      }
      return res.json();
    },
  });

  async function submitEntry(e: React.FormEvent<HTMLFormElement>, kind: "funding" | "prospect") {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = { kind, ...Object.fromEntries(fd.entries()) };
    if (kind === "prospect" && payload.estimatedValueUsd) {
      payload.estimatedValueUsd = Number(payload.estimatedValueUsd);
    } else if (kind === "prospect") {
      delete payload.estimatedValueUsd;
    }

    const res = await fetch("/api/v1/founder/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => null);
      setFormError(j?.error?.message ?? "Failed to save record.");
      return;
    }
    setShowFundingForm(false);
    setShowProspectForm(false);
    await queryClient.invalidateQueries({ queryKey: ["founder-overview"] });
  }

  if (isLoading) {
    return <div className="cz-card p-8 text-sm text-zinc-400">Loading founder telemetry...</div>;
  }

  if (error || !data) {
    return (
      <div className="cz-card flex items-start gap-3 p-8 text-sm text-rose-300">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold text-white">Founder / Platform Admin access required</p>
          <p className="mt-1 text-zinc-400">
            {error instanceof Error ? error.message : "Sign in with a platform_admin account."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Registered Users", value: data.product.registeredUsers, icon: Users },
          { label: "Total Submissions", value: data.product.totalSubmissions, icon: Cpu },
          { label: "Published Challenges", value: data.product.publishedChallenges, icon: Cpu },
          { label: "Active Contests", value: data.product.activeContests, icon: Briefcase },
          { label: "Verified Ecosystems", value: data.product.verifiedEcosystems, icon: Building2 },
          { label: "Commercial Inquiries", value: data.inquiries.length, icon: Coins },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="cz-card p-4">
              <Icon className="h-4 w-4 text-cyan-400" />
              <div className="mt-2 font-mono text-2xl font-semibold text-white">{kpi.value}</div>
              <div className="text-xs text-zinc-400">{kpi.label}</div>
            </div>
          );
        })}
      </div>

      {/* Commercial Inquiries */}
      <section className="cz-card p-6">
        <h2 className="text-base font-semibold text-white">Recent Commercial Inquiries</h2>
        {data.inquiries.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-400">No inquiries logged yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-zinc-400">
                <tr>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Organization</th>
                  <th className="py-2 pr-4">Contact</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {data.inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-2 pr-4 font-mono text-cyan-300">{inq.inquiryType}</td>
                    <td className="py-2 pr-4">{inq.organizationName}</td>
                    <td className="py-2 pr-4">
                      {inq.contactName} ({inq.email})
                    </td>
                    <td className="py-2 pr-4 font-mono">{inq.status}</td>
                    <td className="py-2 text-zinc-400">{inq.createdAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Funding Intelligence */}
      <section className="cz-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Funding Intelligence Database</h2>
          <button
            type="button"
            onClick={() => setShowFundingForm((v) => !v)}
            className="cz-btn cz-btn-ghost text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Opportunity
          </button>
        </div>

        {showFundingForm ? (
          <form onSubmit={(e) => submitEntry(e, "funding")} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input name="name" required placeholder="Program name" className={FIELD} />
            <input name="organization" required placeholder="Organization" className={FIELD} />
            <input name="officialUrl" type="url" required placeholder="https://official-url" className={FIELD} />
            <select name="category" defaultValue="ecosystem_grant" className={FIELD}>
              <option value="ecosystem_grant" className="bg-zinc-900">Ecosystem Grant</option>
              <option value="public_grant" className="bg-zinc-900">Public Grant</option>
              <option value="accelerator" className="bg-zinc-900">Accelerator</option>
              <option value="vc" className="bg-zinc-900">VC</option>
              <option value="research_grant" className="bg-zinc-900">Research Grant</option>
            </select>
            <input name="amountRange" required placeholder="Amount (e.g., Verify on portal)" className={FIELD} />
            <input name="geographicEligibility" required placeholder="Geography (e.g., Global / India)" className={FIELD} />
            <input name="entityRequirements" required placeholder="Entity requirements" className={`${FIELD} sm:col-span-2`} />
            <button type="submit" className="cz-btn cz-btn-primary text-xs">Save Opportunity</button>
          </form>
        ) : null}

        {formError ? <p className="mt-2 text-xs text-rose-400">{formError}</p> : null}

        <div className="mt-4 space-y-2">
          {data.fundingOpportunities.map((f) => (
            <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
              <div>
                <a href={f.officialUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-white hover:text-cyan-300">
                  {f.name} <ExternalLink className="h-3 w-3" />
                </a>
                <div className="text-zinc-400">
                  {f.organization} · {f.geographicEligibility} · {f.entityRequirements}
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-cyan-300">{f.status}</div>
                <div className="text-zinc-500">Verified {f.lastVerifiedAt}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sales Prospects */}
      <section className="cz-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">B2B Sales Pipeline</h2>
          <button
            type="button"
            onClick={() => setShowProspectForm((v) => !v)}
            className="cz-btn cz-btn-ghost text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Prospect
          </button>
        </div>

        {showProspectForm ? (
          <form onSubmit={(e) => submitEntry(e, "prospect")} className="mt-4 grid gap-3 sm:grid-cols-3">
            <input name="organizationName" required placeholder="Organization name" className={FIELD} />
            <select name="category" defaultValue="protocol" className={FIELD}>
              <option value="protocol" className="bg-zinc-900">Protocol</option>
              <option value="startup" className="bg-zinc-900">Startup</option>
              <option value="audit_firm" className="bg-zinc-900">Audit Firm</option>
              <option value="university" className="bg-zinc-900">University</option>
              <option value="infrastructure" className="bg-zinc-900">Infrastructure</option>
            </select>
            <input name="ecosystem" placeholder="Ecosystem focus" className={FIELD} />
            <input name="decisionMaker" placeholder="Decision maker" className={FIELD} />
            <input name="estimatedValueUsd" type="number" placeholder="Est. value (USD)" className={FIELD} />
            <button type="submit" className="cz-btn cz-btn-primary text-xs">Save Prospect</button>
          </form>
        ) : null}

        {data.salesProspects.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-400">No sales prospects added yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {data.salesProspects.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs">
                <div>
                  <div className="font-semibold text-white">{p.organizationName}</div>
                  <div className="text-zinc-400">{p.category} {p.ecosystem ? `· ${p.ecosystem}` : ""}</div>
                </div>
                <div className="font-mono text-cyan-300">{p.stage}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
