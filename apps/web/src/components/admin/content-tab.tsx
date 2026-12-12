"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, History, Plus, RotateCcw, Upload } from "lucide-react";
import { Badge, Button, Card, Input } from "@consinzo/ui";

type ContentEntityType = "challenge" | "mission" | "course";

interface ContentItem {
  entityType: ContentEntityType;
  slug: string;
  title: string;
  ecosystem: string;
  difficulty: string;
  points: number;
  latestVersion: number;
  publicationStatus: string;
  metrics: {
    attempts: number;
    passRate: number | null;
    dropOffPct: number | null;
    avgTimeMs: number | null;
    compileErrors: number;
  };
}

interface ContentRevision {
  id: string;
  entityType: ContentEntityType;
  slug: string;
  version: number;
  status: string;
  title: string;
  ecosystem?: string;
  difficulty?: string;
  points: number;
  payload: Record<string, unknown>;
  hiddenPayload: Record<string, unknown>;
  authorId: string;
  publishedAt?: string;
  createdAt: string;
}

export function ContentTab({ permissions }: { permissions: string[] }) {
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState<"all" | ContentEntityType>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<{ entityType: ContentEntityType; slug: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const [formEntityType, setFormEntityType] = useState<ContentEntityType>("challenge");
  const [formSlug, setFormSlug] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formEcosystem, setFormEcosystem] = useState("ethereum-evm");
  const [formDifficulty, setFormDifficulty] = useState("normal");
  const [formPoints, setFormPoints] = useState("100");
  const [formStarterCode, setFormStarterCode] = useState("// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n");
  const [formPublicTests, setFormPublicTests] = useState("[]");
  const [formHiddenTests, setFormHiddenTests] = useState("[]");
  const [formHints, setFormHints] = useState("");
  const [saving, setSaving] = useState(false);

  const canWrite = permissions.includes("content:write");
  const canPublish = permissions.includes("content:publish");
  const canRollback = permissions.includes("content:rollback");

  const { data, isLoading } = useQuery<{ total: number; items: ContentItem[] }>({
    queryKey: ["admin-content", filterType],
    queryFn: async () => {
      const qs = filterType === "all" ? "" : `?entityType=${filterType}`;
      const res = await fetch(`/api/v1/admin/content${qs}`);
      if (!res.ok) return { total: 0, items: [] };
      return res.json();
    },
  });

  const { data: revData, isLoading: revLoading } = useQuery<{
    revisions: ContentRevision[];
  }>({
    queryKey: ["admin-content-revisions", selected?.entityType, selected?.slug],
    enabled: Boolean(selected),
    queryFn: async () => {
      if (!selected) return { revisions: [] };
      const res = await fetch(
        `/api/v1/admin/content/${encodeURIComponent(selected.slug)}?entityType=${selected.entityType}`
      );
      if (!res.ok) return { revisions: [] };
      return res.json();
    },
  });

  const items = (data?.items ?? []).filter((item) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.slug.toLowerCase().includes(q) ||
      item.ecosystem.toLowerCase().includes(q)
    );
  });

  function openEditorFromItem(item: ContentItem) {
    setSelected({ entityType: item.entityType, slug: item.slug });
    setFormEntityType(item.entityType);
    setFormSlug(item.slug);
    setFormTitle(item.title);
    setFormEcosystem(item.ecosystem || "ethereum-evm");
    setFormDifficulty(item.difficulty || "normal");
    setFormPoints(String(item.points ?? 100));
    setShowCreate(true);
    setPreviewMode(false);
    setNotice(null);
  }

  function openNewDraft() {
    setSelected(null);
    setFormEntityType("challenge");
    setFormSlug("");
    setFormTitle("");
    setFormEcosystem("ethereum-evm");
    setFormDifficulty("normal");
    setFormPoints("100");
    setFormStarterCode("// SPDX-License-Identifier: MIT\npragma solidity ^0.8.24;\n");
    setFormPublicTests("[]");
    setFormHiddenTests("[]");
    setFormHints("");
    setShowCreate(true);
    setPreviewMode(false);
    setNotice(null);
  }

  async function handleSaveRevision(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    try {
      let publicTests: unknown = [];
      let hiddenTests: unknown = [];
      try {
        publicTests = JSON.parse(formPublicTests || "[]");
        hiddenTests = JSON.parse(formHiddenTests || "[]");
      } catch {
        setNotice({ tone: "error", text: "Public tests and hidden tests must be valid JSON." });
        setSaving(false);
        return;
      }

      const res = await fetch("/api/v1/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: formEntityType,
          slug: formSlug.trim().toLowerCase(),
          title: formTitle.trim(),
          ecosystem: formEcosystem.trim(),
          difficulty: formDifficulty.trim(),
          points: Number(formPoints) || 100,
          payload: {
            starterCode: formStarterCode,
            publicTests,
            hints: formHints
              .split("\n")
              .map((h) => h.trim())
              .filter(Boolean),
          },
          hiddenPayload: {
            hiddenTests,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ tone: "error", text: json?.error?.message ?? "Failed to save revision." });
      } else {
        setNotice({
          tone: "ok",
          text: `Saved ${formEntityType} ${formSlug} v${json.revision?.version ?? "?"} as draft.`,
        });
        setSelected({ entityType: formEntityType, slug: formSlug.trim().toLowerCase() });
        await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
        await queryClient.invalidateQueries({ queryKey: ["admin-content-revisions"] });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishOrRollback(
    entityType: ContentEntityType,
    slug: string,
    version: number,
    mode: "publish" | "rollback"
  ) {
    if (!window.confirm(`Are you sure you want to ${mode} ${slug} v${version}?`)) return;
    setNotice(null);
    const res = await fetch(`/api/v1/admin/content/${encodeURIComponent(slug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, version, mode }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ tone: "error", text: json?.error?.message ?? `Failed to ${mode}.` });
      return;
    }
    setNotice({ tone: "ok", text: `${slug} v${version} is now published.` });
    await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-content-revisions"] });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "challenge", "mission", "course"] as const).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={filterType === t ? "primary" : "secondary"}
              onClick={() => setFilterType(t)}
            >
              {t === "all" ? "All Content" : `${t[0]!.toUpperCase()}${t.slice(1)}s`}
            </Button>
          ))}
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by title, slug, chain..."
            className="w-56"
          />
        </div>
        {canWrite && (
          <Button size="sm" onClick={openNewDraft}>
            <Plus className="mr-1.5 h-3.5 w-3.5" /> New Content Draft
          </Button>
        )}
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

      {showCreate && (
        <Card className="space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              {selected ? `Edit & Version: ${selected.slug}` : "Create New Content Draft"}
            </h3>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setPreviewMode((v) => !v)}>
                <Eye className="mr-1.5 h-3.5 w-3.5" /> {previewMode ? "Edit Form" : "Preview"}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setShowCreate(false)}>
                Close
              </Button>
            </div>
          </div>

          {previewMode ? (
            <div className="space-y-2 rounded border border-zinc-800 bg-zinc-950 p-4 text-xs">
              <div className="flex items-center gap-2">
                <Badge tone="neutral">{formEntityType}</Badge>
                <Badge tone="blue">{formEcosystem}</Badge>
                <Badge tone="amber">{formDifficulty}</Badge>
                <span className="text-zinc-400">{formPoints} pts</span>
              </div>
              <div className="text-base font-semibold text-white">{formTitle || "(Untitled)"}</div>
              <div className="text-zinc-400">Slug: {formSlug || "(none)"}</div>
              <div>
                <div className="mb-1 font-medium text-zinc-300">Starter Code</div>
                <pre className="overflow-x-auto rounded bg-zinc-900 p-2 font-mono text-[11px] text-zinc-200">
                  {formStarterCode}
                </pre>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveRevision} className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Entity Type</label>
                <select
                  value={formEntityType}
                  onChange={(e) => setFormEntityType(e.target.value as ContentEntityType)}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="challenge">Challenge</option>
                  <option value="mission">Security Mission</option>
                  <option value="course">Academy Course</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Slug (lowercase-hyphens)</label>
                <Input
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value)}
                  placeholder="erc20-vault-guard"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Title</label>
                <Input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="ERC-20 Vault Guard"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">Chain</label>
                  <Input value={formEcosystem} onChange={(e) => setFormEcosystem(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">Difficulty</label>
                  <Input value={formDifficulty} onChange={(e) => setFormDifficulty(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-zinc-400">Points</label>
                  <Input
                    type="number"
                    value={formPoints}
                    onChange={(e) => setFormPoints(e.target.value)}
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] text-zinc-400">Starter Code</label>
                <textarea
                  value={formStarterCode}
                  onChange={(e) => setFormStarterCode(e.target.value)}
                  rows={4}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-xs text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Public Tests (JSON)</label>
                <textarea
                  value={formPublicTests}
                  onChange={(e) => setFormPublicTests(e.target.value)}
                  rows={3}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-xs text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-amber-300">
                  Hidden Tests (JSON — server-only, never sent to non-authorized clients)
                </label>
                <textarea
                  value={formHiddenTests}
                  onChange={(e) => setFormHiddenTests(e.target.value)}
                  rows={3}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-xs text-zinc-100"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] text-zinc-400">Hints (one per line)</label>
                <textarea
                  value={formHints}
                  onChange={(e) => setFormHints(e.target.value)}
                  rows={2}
                  className="w-full rounded border border-zinc-800 bg-zinc-950 p-2 text-xs text-zinc-100"
                />
              </div>
              {canWrite && (
                <div className="md:col-span-2 flex justify-end">
                  <Button type="submit" size="sm" disabled={saving}>
                    {saving ? "Saving..." : "Save New Draft Revision"}
                  </Button>
                </div>
              )}
            </form>
          )}
        </Card>
      )}

      {selected && (
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <History className="h-4 w-4 text-zinc-400" />
              Revision History: {selected.entityType} / {selected.slug}
            </h3>
            <Button size="sm" variant="secondary" onClick={() => setSelected(null)}>
              Hide History
            </Button>
          </div>
          {revLoading ? (
            <div className="text-xs text-zinc-500">Loading revisions...</div>
          ) : (revData?.revisions ?? []).length === 0 ? (
            <div className="text-xs text-zinc-500">
              No custom DB revisions saved yet (serving built-in catalog v1).
            </div>
          ) : (
            <div className="space-y-2">
              {revData?.revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded border border-zinc-800 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge tone={rev.status === "published" ? "green" : "neutral"}>
                      v{rev.version} ({rev.status})
                    </Badge>
                    <span className="font-medium text-white">{rev.title}</span>
                    <span className="text-zinc-500">
                      {new Date(rev.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {rev.status !== "published" && canPublish && (
                      <Button
                        size="sm"
                        onClick={() =>
                          handlePublishOrRollback(rev.entityType, rev.slug, rev.version, "publish")
                        }
                      >
                        <Upload className="mr-1 h-3 w-3" /> Publish
                      </Button>
                    )}
                    {rev.status === "archived" && canRollback && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          handlePublishOrRollback(rev.entityType, rev.slug, rev.version, "rollback")
                        }
                      >
                        <RotateCcw className="mr-1 h-3 w-3" /> Roll Back
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Card className="overflow-x-auto p-4">
        {isLoading ? (
          <div className="text-xs text-zinc-500">Loading content catalog & metrics...</div>
        ) : items.length === 0 ? (
          <div className="text-xs text-zinc-500">No content matches your filter.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500">
                <th className="py-2">Title</th>
                <th className="py-2">Type</th>
                <th className="py-2">Chain</th>
                <th className="py-2">Difficulty</th>
                <th className="py-2">Ver / Status</th>
                <th className="py-2">Attempts</th>
                <th className="py-2">Pass Rate</th>
                <th className="py-2">Drop-off</th>
                <th className="py-2">Avg Time</th>
                <th className="py-2">Compile Errs</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={`${item.entityType}:${item.slug}`} className="border-b border-zinc-900">
                  <td className="py-2">
                    <div className="font-medium text-white">{item.title}</div>
                    <div className="font-mono text-[10px] text-zinc-500">{item.slug}</div>
                  </td>
                  <td className="py-2">
                    <Badge tone="neutral">{item.entityType}</Badge>
                  </td>
                  <td className="py-2 text-zinc-300">{item.ecosystem}</td>
                  <td className="py-2 text-zinc-300">{item.difficulty}</td>
                  <td className="py-2">
                    <Badge tone={item.publicationStatus === "published" ? "green" : "amber"}>
                      v{item.latestVersion} {item.publicationStatus}
                    </Badge>
                  </td>
                  <td className="py-2 text-zinc-300">{item.metrics.attempts}</td>
                  <td className="py-2 text-zinc-300">
                    {item.metrics.passRate !== null ? `${item.metrics.passRate}%` : "No data yet"}
                  </td>
                  <td className="py-2 text-zinc-300">
                    {item.metrics.dropOffPct !== null ? `${item.metrics.dropOffPct}%` : "No data yet"}
                  </td>
                  <td className="py-2 text-zinc-300">
                    {item.metrics.avgTimeMs !== null ? `${item.metrics.avgTimeMs}ms` : "No data yet"}
                  </td>
                  <td className="py-2 text-zinc-300">{item.metrics.compileErrors}</td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setSelected({ entityType: item.entityType, slug: item.slug })
                        }
                      >
                        Revisions
                      </Button>
                      {canWrite && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openEditorFromItem(item)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
