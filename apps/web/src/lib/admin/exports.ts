import crypto from "node:crypto";
import zlib from "node:zlib";
import { ConsinzoError } from "@consinzo/shared";
import { getServerEnv } from "@/lib/env";
import { readDb, writeDb } from "@/lib/store";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { recordAdminAudit } from "./audit";

export type ExportDataset =
  | "users"
  | "submissions"
  | "competitions"
  | "certificates"
  | "feedback"
  | "audit_logs";

export type ExportFormat = "csv" | "xlsx" | "json";

export const DATASET_ALLOWED_COLUMNS: Record<ExportDataset, readonly string[]> = {
  users: [
    "id",
    "username",
    "displayName",
    "email",
    "walletAddress",
    "authProvider",
    "roles",
    "status",
    "totalPoints",
    "challengesCompleted",
    "createdAt",
  ],
  submissions: [
    "id",
    "userId",
    "challengeSlug",
    "runnerName",
    "status",
    "score",
    "maxPoints",
    "passed",
    "durationMs",
    "averageGasUsed",
    "createdAt",
  ],
  competitions: [
    "slug",
    "title",
    "contestType",
    "visibility",
    "status",
    "startsAt",
    "endsAt",
    "registeredCount",
  ],
  certificates: ["userId", "achievementId", "awardedAt"],
  feedback: ["id", "name", "email", "topic", "rating", "message", "status", "handled", "createdAt"],
  audit_logs: ["id", "actorId", "action", "targetType", "targetId", "reason", "ipAddress", "createdAt"],
};

export const PII_DATASETS = new Set<ExportDataset>(["users", "feedback"]);
const FORBIDDEN_FIELDS = new Set([
  "passwordHash",
  "password_hash",
  "totpSecret",
  "totpSecretEncrypted",
  "recoveryCodesHashes",
  "tokenHash",
  "sessionToken",
  "apiKey",
]);

/** Neutralise CSV/spreadsheet formula injection (=, +, -, @, tab, CR). */
export function neutralizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = typeof value === "object" ? JSON.stringify(value) : String(value);
  const trimmed = str.replace(/^[\s\u00A0]+/, "");
  if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@\t\r]/.test(trimmed)) {
    return `'${str}`;
  }
  return str;
}

export function serializeToCsv(rows: Array<Record<string, unknown>>, columns: string[]): string {
  const escape = (cell: string) => `"${cell.replace(/"/g, '""')}"`;
  const header = columns.map((c) => escape(neutralizeSpreadsheetCell(c))).join(",");
  const lines = rows.map((row) =>
    columns.map((col) => escape(neutralizeSpreadsheetCell(row[col]))).join(",")
  );
  return [header, ...lines].join("\r\n");
}

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]!;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildMinimalZip(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const crc = crc32(entry.data);
    const compressed = zlib.deflateRawSync(entry.data);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    localParts.push(local, compressed);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(entry.data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    centralParts.push(central);
    offset += local.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export function serializeToXlsx(rows: Array<Record<string, unknown>>, columns: string[]): Buffer {
  const allRows = [
    columns.map((c) => neutralizeSpreadsheetCell(c)),
    ...rows.map((r) => columns.map((c) => neutralizeSpreadsheetCell(r[c]))),
  ];

  const sheetRowsXml = allRows
    .map((cells, rIdx) => {
      const cellsXml = cells
        .map((val, cIdx) => {
          const colLetter = String.fromCharCode(65 + (cIdx % 26));
          const ref = `${colLetter}${rIdx + 1}`;
          return `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(val)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rIdx + 1}">${cellsXml}</row>`;
    })
    .join("");

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRowsXml}</sheetData></worksheet>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Export" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`;

  return buildMinimalZip([
    { name: "[Content_Types].xml", data: Buffer.from(contentTypes, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(rels, "utf8") },
    { name: "xl/workbook.xml", data: Buffer.from(workbook, "utf8") },
    { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(workbookRels, "utf8") },
    { name: "xl/worksheets/sheet1.xml", data: Buffer.from(sheetXml, "utf8") },
  ]);
}

async function fetchDatasetRows(dataset: ExportDataset): Promise<Array<Record<string, unknown>>> {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    if (dataset === "users") {
      const { data } = await supabase.from("profiles").select("*").limit(5000);
      return (data ?? []).map((u) => ({
        id: u.id,
        username: u.username,
        displayName: u.display_name,
        email: "",
        walletAddress: "",
        authProvider: "password",
        roles: [],
        status: u.status ?? "active",
        totalPoints: u.total_points,
        challengesCompleted: u.challenges_completed,
        createdAt: u.created_at,
      }));
    }
    if (dataset === "submissions") {
      const { data } = await supabase.from("submissions").select("*").limit(5000);
      return (data ?? []).map((s) => ({
        id: s.id,
        userId: s.user_id,
        challengeSlug: s.challenge_id,
        runnerName: s.runner_name,
        status: s.status,
        score: s.score,
        maxPoints: s.max_points,
        passed: s.passed,
        durationMs: s.duration_ms,
        averageGasUsed: s.average_gas_used,
        createdAt: s.created_at,
      }));
    }
    if (dataset === "competitions") {
      const { data } = await supabase.from("contests").select("*").limit(1000);
      return (data ?? []).map((c) => ({
        slug: c.slug,
        title: c.title,
        contestType: c.contest_type,
        visibility: c.visibility,
        status: c.status,
        startsAt: c.starts_at,
        endsAt: c.ends_at,
        registeredCount: 0,
      }));
    }
    if (dataset === "certificates") {
      const { data } = await supabase.from("user_achievements").select("*").limit(5000);
      return (data ?? []).map((a) => ({
        userId: a.user_id,
        achievementId: a.achievement_id,
        awardedAt: a.awarded_at,
      }));
    }
    if (dataset === "feedback") {
      const { data } = await supabase.from("contact_messages").select("*").limit(5000);
      return (data ?? []).map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        topic: m.topic,
        rating: m.rating,
        message: m.message,
        status: m.status,
        handled: m.handled,
        createdAt: m.created_at,
      }));
    }
    const { data } = await supabase.from("admin_audit_logs").select("*").limit(5000);
    return (data ?? []).map((l) => ({
      id: l.id,
      actorId: l.actor_id,
      action: l.action,
      targetType: l.target_type,
      targetId: l.target_id,
      reason: l.reason,
      ipAddress: l.ip_address,
      createdAt: l.created_at,
    }));
  }

  const db = readDb();
  if (dataset === "users") {
    return db.users.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      email: u.email,
      walletAddress: u.walletAddress ?? "",
      authProvider: u.authProvider ?? "password",
      roles: u.roles.join("|"),
      status: u.status ?? "active",
      totalPoints: u.totalPoints,
      challengesCompleted: u.challengesCompleted,
      createdAt: u.createdAt,
    }));
  }
  if (dataset === "submissions") {
    return db.submissions.map((s) => ({
      id: s.id,
      userId: s.userId,
      challengeSlug: s.challengeSlug,
      runnerName: s.runnerName,
      status: s.status,
      score: s.score,
      maxPoints: s.maxPoints,
      passed: s.passed,
      durationMs: s.durationMs,
      averageGasUsed: s.averageGasUsed ?? "",
      createdAt: s.createdAt,
    }));
  }
  if (dataset === "competitions") {
    return db.contests.map((c) => ({
      slug: c.slug,
      title: c.title,
      contestType: c.contestType,
      visibility: c.visibility,
      status: c.status ?? "published",
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      registeredCount: c.registeredUserIds.length,
    }));
  }
  if (dataset === "certificates") {
    return db.achievements.map((a) => ({
      userId: a.userId,
      achievementId: a.achievementId,
      awardedAt: a.awardedAt,
    }));
  }
  if (dataset === "feedback") {
    return db.contactMessages.map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      topic: m.topic,
      rating: m.rating ?? "",
      message: m.message,
      status: m.status ?? (m.handled ? "resolved" : "open"),
      handled: Boolean(m.handled),
      createdAt: m.createdAt,
    }));
  }
  return db.adminAuditLogs.map((l) => ({
    id: l.id,
    actorId: l.actorId,
    action: l.action,
    targetType: l.targetType,
    targetId: l.targetId,
    reason: l.reason ?? "",
    ipAddress: l.ipAddress ?? "",
    createdAt: l.createdAt,
  }));
}

export async function createDataExportJob(input: {
  requesterId: string;
  dataset: ExportDataset;
  format: ExportFormat;
  columns?: string[];
  reason: string;
  ipAddress: string;
  userAgent: string;
}) {
  const allowed = DATASET_ALLOWED_COLUMNS[input.dataset];
  const selectedColumns =
    input.columns && input.columns.length > 0
      ? input.columns.filter((c) => allowed.includes(c) && !FORBIDDEN_FIELDS.has(c))
      : [...allowed];

  if (selectedColumns.length === 0) {
    throw new ConsinzoError("VALIDATION_ERROR", "Select at least one valid export column.", 400);
  }

  const rows = await fetchDatasetRows(input.dataset);
  const filteredRows = rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const col of selectedColumns) {
      out[col] = row[col];
    }
    return out;
  });

  let contentBuffer: Buffer;
  if (input.format === "csv") {
    contentBuffer = Buffer.from(serializeToCsv(filteredRows, selectedColumns), "utf8");
  } else if (input.format === "xlsx") {
    contentBuffer = serializeToXlsx(filteredRows, selectedColumns);
  } else {
    contentBuffer = Buffer.from(JSON.stringify(filteredRows, null, 2), "utf8");
  }

  const rawToken = crypto.randomBytes(24).toString("base64url");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const id = crypto.randomUUID();
  const nowMs = Date.now();
  const expiresAt = new Date(nowMs + 15 * 60 * 1000).toISOString();
  const contentBase64 = contentBuffer.toString("base64");
  const includesPii = PII_DATASETS.has(input.dataset);

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    await supabase.from("data_export_jobs").insert({
      id,
      requester_id: input.requesterId,
      dataset: input.dataset,
      format: input.format,
      includes_pii: includesPii,
      columns: selectedColumns,
      reason: input.reason.trim(),
      status: "ready",
      row_count: filteredRows.length,
      download_token_hash: tokenHash,
      content_text: contentBase64,
      expires_at: expiresAt,
    });
  } else {
    const db = readDb();
    db.dataExportJobs.unshift({
      id,
      requesterId: input.requesterId,
      dataset: input.dataset,
      format: input.format,
      includesPii,
      filters: {},
      columns: selectedColumns,
      reason: input.reason.trim(),
      status: "ready",
      rowCount: filteredRows.length,
      downloadTokenHash: tokenHash,
      contentBase64,
      expiresAt,
      createdAt: new Date(nowMs).toISOString(),
    });
    writeDb(db);
  }

  await recordAdminAudit({
    actorId: input.requesterId,
    action: "data.export_created",
    targetType: "data_export",
    targetId: id,
    metadata: {
      dataset: input.dataset,
      format: input.format,
      includesPii,
      rowCount: filteredRows.length,
      columns: selectedColumns,
    },
    reason: input.reason.trim(),
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return {
    id,
    dataset: input.dataset,
    format: input.format,
    includesPii,
    rowCount: filteredRows.length,
    expiresAt,
    downloadUrl: `/api/v1/admin/exports/${id}?token=${encodeURIComponent(rawToken)}`,
  };
}

export async function listDataExportJobs(requesterId: string) {
  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data } = await supabase
      .from("data_export_jobs")
      .select("id, dataset, format, includes_pii, row_count, status, reason, expires_at, downloaded_at, created_at")
      .eq("requester_id", requesterId)
      .order("created_at", { ascending: false })
      .limit(30);
    return data ?? [];
  }
  const db = readDb();
  return db.dataExportJobs
    .filter((j) => j.requesterId === requesterId)
    .map(({ contentBase64: _c, downloadTokenHash: _h, ...rest }) => rest);
}

export async function downloadDataExportJob(input: {
  jobId: string;
  token: string;
  requesterId: string;
  ipAddress: string;
  userAgent: string;
}) {
  const tokenHash = crypto.createHash("sha256").update(input.token).digest("hex");
  const nowIso = new Date().toISOString();

  const supabase = getServerEnv().isSupabaseConfigured ? getSupabaseAdminClient() : null;
  if (supabase) {
    const { data: job } = await supabase
      .from("data_export_jobs")
      .select("*")
      .eq("id", input.jobId)
      .maybeSingle();
    if (!job || String(job.requester_id) !== input.requesterId) {
      throw new ConsinzoError("FORBIDDEN", "Export job not found for this user.", 403);
    }
    if (job.downloaded_at) {
      throw new ConsinzoError("EXPORT_ALREADY_USED", "This single-use export link has already been downloaded.", 410);
    }
    if (String(job.expires_at) <= nowIso) {
      throw new ConsinzoError("EXPORT_EXPIRED", "This export link has expired.", 410);
    }
    const storedHash = Buffer.from(String(job.download_token_hash ?? ""), "utf8");
    const suppliedHash = Buffer.from(tokenHash, "utf8");
    if (storedHash.length !== suppliedHash.length || !crypto.timingSafeEqual(storedHash, suppliedHash)) {
      throw new ConsinzoError("FORBIDDEN", "Invalid export download token.", 403);
    }
    await supabase
      .from("data_export_jobs")
      .update({ downloaded_at: nowIso })
      .eq("id", input.jobId);

    await recordAdminAudit({
      actorId: input.requesterId,
      action: "data.export_downloaded",
      targetType: "data_export",
      targetId: input.jobId,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });

    return {
      dataset: String(job.dataset) as ExportDataset,
      format: String(job.format) as ExportFormat,
      buffer: Buffer.from(String(job.content_text ?? ""), "base64"),
    };
  }

  const db = readDb();
  const job = db.dataExportJobs.find((j) => j.id === input.jobId);
  if (!job || job.requesterId !== input.requesterId) {
    throw new ConsinzoError("FORBIDDEN", "Export job not found for this user.", 403);
  }
  if (job.downloadedAt) {
    throw new ConsinzoError("EXPORT_ALREADY_USED", "This single-use export link has already been downloaded.", 410);
  }
  if (job.expiresAt <= nowIso) {
    throw new ConsinzoError("EXPORT_EXPIRED", "This export link has expired.", 410);
  }
  const storedHash = Buffer.from(job.downloadTokenHash ?? "", "utf8");
  const suppliedHash = Buffer.from(tokenHash, "utf8");
  if (storedHash.length !== suppliedHash.length || !crypto.timingSafeEqual(storedHash, suppliedHash)) {
    throw new ConsinzoError("FORBIDDEN", "Invalid export download token.", 403);
  }
  job.downloadedAt = nowIso;
  writeDb(db);

  await recordAdminAudit({
    actorId: input.requesterId,
    action: "data.export_downloaded",
    targetType: "data_export",
    targetId: input.jobId,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return {
    dataset: job.dataset,
    format: job.format,
    buffer: Buffer.from(job.contentBase64 ?? "", "base64"),
  };
}
