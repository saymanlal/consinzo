"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Building2, Scale, Trophy } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

interface CompetitionsConsoleData {
  competitions: Array<{
    slug: string;
    title: string;
    contestType?: string;
    contest_type?: string;
    status?: string;
    approvalStatus?: string;
    approval_status?: string;
    leaderboardFrozen?: boolean;
    leaderboard_frozen?: boolean;
  }>;
  plagiarismFlags: Array<{
    id: string;
    contestSlug?: string;
    contest_slug?: string;
    challengeSlug?: string;
    challenge_slug?: string;
    userAUsername?: string;
    userBUsername?: string;
    similarityPercent?: number;
    similarity_percent?: number;
    status: string;
    appealStatus?: string;
    appeal_status?: string;
    submissionAFiles?: Array<{ path: string; content: string }>;
    submissionBFiles?: Array<{ path: string; content: string }>;
  }>;
  organisations: Array<{
    id: string;
    name: string;
    slug: string;
    contactEmail?: string;
    contact_email?: string;
    verified: boolean;
  }>;
  certificates: Array<{
    id: string;
    certificateCode?: string;
    certificate_code?: string;
    userId?: string;
    user_id?: string;
    username?: string;
    title: string;
    revokedAt?: string | null;
    revoked_at?: string | null;
  }>;
}

export function CompetitionsTab({ permissions }: { permissions: string[] }) {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState<"contests" | "plagiarism" | "orgs" | "certs">("contests");
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [selectedFlagId, setSelectedFlagId] = useState<string | null>(null);

  const [orgSlug, setOrgSlug] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgEmail, setOrgEmail] = useState("");

  const [certUserId, setCertUserId] = useState("");
  const [certTitle, setCertTitle] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyResult, setVerifyResult] = useState<string | null>(null);

  const canManageContests = permissions.includes("competitions:manage");
  const canManageOrgs = permissions.includes("organizers:manage");
  const canManageCerts = permissions.includes("certificates:manage");

  const { data, isLoading } = useQuery<CompetitionsConsoleData>({
    queryKey: ["admin-competitions-console"],
    queryFn: async () => {
      const res = await fetch("/api/v1/admin/competitions");
      if (!res.ok) {
        return { competitions: [], plagiarismFlags: [], organisations: [], certificates: [] };
      }
      return res.json();
    },
  });

  async function postAction(payload: Record<string, unknown>, okMessage: string) {
    setNotice(null);
    const res = await fetch("/api/v1/admin/competitions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? "Action failed." });
      return null;
    }
    setNotice({ tone: "ok", text: okMessage });
    await queryClient.invalidateQueries({ queryKey: ["admin-competitions-console"] });
    return json;
  }

  const selectedFlag = (data?.plagiarismFlags ?? []).find((f) => f.id === selectedFlagId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={subTab === "contests" ? "primary" : "secondary"}
          onClick={() => setSubTab("contests")}
        >
          <Trophy className="mr-1.5 h-3.5 w-3.5" /> Competitions & Leaderboards
        </Button>
        <Button
          size="sm"
          variant={subTab === "plagiarism" ? "primary" : "secondary"}
          onClick={() => setSubTab("plagiarism")}
        >
          <Scale className="mr-1.5 h-3.5 w-3.5" /> Plagiarism & Appeals
        </Button>
        <Button
          size="sm"
          variant={subTab === "orgs" ? "primary" : "secondary"}
          onClick={() => setSubTab("orgs")}
        >
          <Building2 className="mr-1.5 h-3.5 w-3.5" /> Organisations
        </Button>
        <Button
          size="sm"
          variant={subTab === "certs" ? "primary" : "secondary"}
          onClick={() => setSubTab("certs")}
        >
          <Award className="mr-1.5 h-3.5 w-3.5" /> Certificates
        </Button>
      </div>

      {notice && (
        <div
          className={`rounded border px-3 py-2 text-xs ${
            notice.tone === "ok"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-red-500/40 bg-red-500/10 text-red-200"
          }`}
        >
          {notice.text}
        </div>
      )}

      {subTab === "contests" && (
        <Card className="overflow-x-auto p-4">
          {isLoading ? (
            <div className="text-xs text-zinc-500">Loading competitions...</div>
          ) : (data?.competitions ?? []).length === 0 ? (
            <div className="text-xs text-zinc-500">No competitions created yet.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-500">
                  <th className="py-2">Competition</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Approval</th>
                  <th className="py-2">Leaderboard</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data?.competitions.map((c) => {
                  const frozen = Boolean(c.leaderboardFrozen ?? c.leaderboard_frozen);
                  const approval = c.approvalStatus ?? c.approval_status ?? "pending";
                  return (
                    <tr key={c.slug} className="border-b border-zinc-900">
                      <td className="py-2">
                        <div className="font-medium text-white">{c.title}</div>
                        <div className="font-mono text-[10px] text-zinc-500">{c.slug}</div>
                      </td>
                      <td className="py-2">
                        <Badge tone="neutral">{c.status ?? "published"}</Badge>
                      </td>
                      <td className="py-2">
                        <Badge tone={approval === "approved" ? "green" : "amber"}>{approval}</Badge>
                      </td>
                      <td className="py-2">
                        <Badge tone={frozen ? "amber" : "green"}>
                          {frozen ? "Frozen" : "Live"}
                        </Badge>
                      </td>
                      <td className="py-2 text-right">
                        {canManageContests && (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                postAction(
                                  { type: "competition", slug: c.slug, action: "approve" },
                                  `Approved ${c.slug}.`
                                )
                              }
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                postAction(
                                  {
                                    type: "competition",
                                    slug: c.slug,
                                    action: frozen
                                      ? "unfreeze_leaderboard"
                                      : "freeze_leaderboard",
                                  },
                                  `Leaderboard ${frozen ? "unfrozen" : "frozen"}.`
                                )
                              }
                            >
                              {frozen ? "Unfreeze" : "Freeze"}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                if (!window.confirm(`End competition ${c.slug} early?`)) return;
                                postAction(
                                  { type: "competition", slug: c.slug, action: "end_early" },
                                  `Ended ${c.slug}.`
                                );
                              }}
                            >
                              End
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {subTab === "plagiarism" && (
        <div className="space-y-4">
          <Card className="overflow-x-auto p-4">
            {(data?.plagiarismFlags ?? []).length === 0 ? (
              <div className="text-xs text-zinc-500">No plagiarism or proctoring flags.</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500">
                    <th className="py-2">Contest / Challenge</th>
                    <th className="py-2">Users</th>
                    <th className="py-2">Similarity</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Appeal</th>
                    <th className="py-2 text-right">Review</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.plagiarismFlags.map((f) => (
                    <tr key={f.id} className="border-b border-zinc-900">
                      <td className="py-2 text-white">
                        {f.contestSlug ?? f.contest_slug} / {f.challengeSlug ?? f.challenge_slug}
                      </td>
                      <td className="py-2 text-zinc-300">
                        @{f.userAUsername ?? "A"} vs @{f.userBUsername ?? "B"}
                      </td>
                      <td className="py-2 text-amber-300">
                        {f.similarityPercent ?? f.similarity_percent ?? 0}%
                      </td>
                      <td className="py-2">
                        <Badge tone={f.status === "confirmed_plagiarism" ? "red" : "neutral"}>
                          {f.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-zinc-400">
                        {f.appealStatus ?? f.appeal_status ?? "none"}
                      </td>
                      <td className="py-2 text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setSelectedFlagId(f.id)}
                        >
                          Side-by-Side
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          {selectedFlag && (
            <Card className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">
                  Side-by-Side Comparison: @{selectedFlag.userAUsername} vs @
                  {selectedFlag.userBUsername}
                </h4>
                <Button size="sm" variant="secondary" onClick={() => setSelectedFlagId(null)}>
                  Close
                </Button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <div className="mb-1 text-xs text-zinc-400">@{selectedFlag.userAUsername}</div>
                  <pre className="max-h-56 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-[11px] text-zinc-200">
                    {(selectedFlag.submissionAFiles ?? [])
                      .map((x) => `// ${x.path}\n${x.content}`)
                      .join("\n\n") || "No code snapshot."}
                  </pre>
                </div>
                <div>
                  <div className="mb-1 text-xs text-zinc-400">@{selectedFlag.userBUsername}</div>
                  <pre className="max-h-56 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-[11px] text-zinc-200">
                    {(selectedFlag.submissionBFiles ?? [])
                      .map((x) => `// ${x.path}\n${x.content}`)
                      .join("\n\n") || "No code snapshot."}
                  </pre>
                </div>
              </div>
              {canManageContests && (
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      postAction(
                        {
                          type: "plagiarism_review",
                          flagId: selectedFlag.id,
                          status: "confirmed_plagiarism",
                          appealStatus: "rejected",
                        },
                        "Confirmed plagiarism."
                      )
                    }
                  >
                    Confirm Plagiarism
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      postAction(
                        {
                          type: "plagiarism_review",
                          flagId: selectedFlag.id,
                          status: "dismissed_false_positive",
                          appealStatus: "accepted",
                        },
                        "Dismissed as false positive."
                      )
                    }
                  >
                    Dismiss / Accept Appeal
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {subTab === "orgs" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h3 className="text-sm font-semibold text-white">Create Organisation</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction(
                  {
                    type: "organisation",
                    mode: "create",
                    slug: orgSlug,
                    name: orgName,
                    contactEmail: orgEmail,
                  },
                  `Created organisation ${orgSlug}.`
                );
                setOrgSlug("");
                setOrgName("");
                setOrgEmail("");
              }}
              className="space-y-2"
            >
              <Input
                value={orgSlug}
                onChange={(e) => setOrgSlug(e.target.value)}
                placeholder="Slug (e.g. eth-global)"
                required
                disabled={!canManageOrgs}
              />
              <Input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Organisation Name"
                required
                disabled={!canManageOrgs}
              />
              <Input
                type="email"
                value={orgEmail}
                onChange={(e) => setOrgEmail(e.target.value)}
                placeholder="contact@org.org"
                disabled={!canManageOrgs}
              />
              {canManageOrgs && (
                <Button type="submit" size="sm">
                  Create Organisation
                </Button>
              )}
            </form>
          </Card>

          <Card className="space-y-2 p-4">
            <h3 className="text-sm font-semibold text-white">Organisations</h3>
            {(data?.organisations ?? []).length === 0 ? (
              <div className="text-xs text-zinc-500">No organisations registered yet.</div>
            ) : (
              data?.organisations.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded border border-zinc-800 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-white">{o.name}</div>
                    <div className="text-zinc-500">{o.slug}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={o.verified ? "green" : "neutral"}>
                      {o.verified ? "Verified" : "Unverified"}
                    </Badge>
                    {canManageOrgs && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          postAction(
                            {
                              type: "organisation",
                              mode: "verify",
                              slug: o.slug,
                              verified: !o.verified,
                            },
                            `Updated ${o.slug}.`
                          )
                        }
                      >
                        {o.verified ? "Unverify" : "Verify"}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {subTab === "certs" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="space-y-3 p-4">
            <h3 className="text-sm font-semibold text-white">Issue & Verify Certificates</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await postAction(
                  { type: "certificate", mode: "issue", userId: certUserId, title: certTitle },
                  "Certificate issued."
                );
                setCertUserId("");
                setCertTitle("");
              }}
              className="space-y-2"
            >
              <Input
                value={certUserId}
                onChange={(e) => setCertUserId(e.target.value)}
                placeholder="User ID"
                required
                disabled={!canManageCerts}
              />
              <Input
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                placeholder="Certificate Title"
                required
                disabled={!canManageCerts}
              />
              {canManageCerts && (
                <Button type="submit" size="sm">
                  Issue Certificate
                </Button>
              )}
            </form>

            <div className="border-t border-zinc-800 pt-3">
              <div className="flex gap-2">
                <Input
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="CERT-XXXXXXXX"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const res = await postAction(
                      { type: "certificate", mode: "verify", certificateCode: verifyCode },
                      "Verification checked."
                    );
                    if (res) {
                      setVerifyResult(
                        res.valid
                          ? `VALID: ${res.certificate?.title}`
                          : "INVALID OR REVOKED"
                      );
                    }
                  }}
                >
                  Verify Code
                </Button>
              </div>
              {verifyResult && <div className="mt-2 text-xs text-zinc-300">{verifyResult}</div>}
            </div>
          </Card>

          <Card className="space-y-2 p-4">
            <h3 className="text-sm font-semibold text-white">Issued Certificates</h3>
            {(data?.certificates ?? []).length === 0 ? (
              <div className="text-xs text-zinc-500">No certificates issued yet.</div>
            ) : (
              data?.certificates.map((c) => {
                const code = c.certificateCode ?? c.certificate_code ?? "";
                const revoked = Boolean(c.revokedAt ?? c.revoked_at);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded border border-zinc-800 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-white">{c.title}</div>
                      <div className="font-mono text-[10px] text-zinc-400">
                        {code} · @{c.username ?? c.userId ?? c.user_id}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={revoked ? "red" : "green"}>
                        {revoked ? "Revoked" : "Valid"}
                      </Badge>
                      {!revoked && canManageCerts && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const reason = window.prompt("Reason for revoking certificate:");
                            if (!reason) return;
                            postAction(
                              {
                                type: "certificate",
                                mode: "revoke",
                                certificateCode: code,
                                reason,
                              },
                              `Revoked ${code}.`
                            );
                          }}
                        >
                          Revoke
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
