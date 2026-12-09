#!/usr/bin/env node
/**
 * Creates (or updates) an account and gives it an admin role.
 *
 *   ADMIN_PASSWORD='...' pnpm admin:create --email you@example.com
 *   pnpm admin:create --email you@example.com            # asks for the password, hidden
 *   pnpm admin:create --email you@example.com --role platform_admin --username yourname
 *
 * With NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set (in the environment or in
 * .env.local) it works on that Supabase project. Without them it works on the local
 * development store in .data/.
 *
 * The password is never written to disk or printed. If the account already exists its
 * password is left alone unless --reset-password is given.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const ADMIN_ROLES = ["super_admin", "platform_admin"] as const;
type AdminRole = (typeof ADMIN_ROLES)[number];

function loadLocalEnvFiles() {
  for (const filename of [".env.local", ".env", "apps/web/.env.local"]) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) process.env[key] = val;
    }
  }
}

function parseArgs(argv: string[]) {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) out[key] = true;
    else {
      out[key] = next;
      i++;
    }
  }
  return out;
}

function fail(message: string): never {
  console.error(`\nError: ${message}`);
  process.exit(1);
}

function askHidden(question: string): Promise<string> {
  if (!process.stdin.isTTY) {
    fail("No ADMIN_PASSWORD set and no terminal to ask on. Set ADMIN_PASSWORD in the environment.");
  }
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
    let muted = false;
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
      if (!muted) write.call(rl, s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    muted = true;
  });
}

function usernameFromEmail(email: string): string {
  const base = email.split("@")[0]!.toLowerCase().replace(/[^a-z0-9_-]/g, "_").slice(0, 32);
  return base.length >= 3 ? base : `${base}_admin`.slice(0, 32);
}

function hashPassword(password: string): string {
  // Same format as apps/web/src/lib/auth.ts.
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

async function findAuthUserByEmail(supabase: SupabaseClient, email: string) {
  for (let page = 1; page <= 200; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Could not list users: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function runSupabase(opts: {
  url: string;
  serviceKey: string;
  email: string;
  username: string;
  role: AdminRole;
  resetPassword: boolean;
  getPassword: () => Promise<string>;
}) {
  const supabase = createClient(opts.url, opts.serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  console.log(`Target: Supabase project ${new URL(opts.url).host}`);

  let user = await findAuthUserByEmail(supabase, opts.email);
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: opts.email,
      password: await opts.getPassword(),
      email_confirm: true,
      user_metadata: { username: opts.username, display_name: opts.username },
    });
    if (error || !data.user) fail(`Could not create the account: ${error?.message ?? "unknown error"}`);
    user = data.user;
    console.log("Account created.");
  } else if (opts.resetPassword) {
    const { error } = await supabase.auth.admin.updateUserById(user.id, {
      password: await opts.getPassword(),
      email_confirm: true,
    });
    if (error) fail(`Could not reset the password: ${error.message}`);
    console.log("Account already existed. Password reset.");
  } else {
    console.log("Account already existed. Password left unchanged (use --reset-password to change it).");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", user.id)
    .maybeSingle();
  let username = profile?.username as string | undefined;
  if (!profile) {
    username = opts.username;
    const { data: taken } = await supabase.from("profiles").select("id").eq("username", username).maybeSingle();
    if (taken) username = `${username.slice(0, 27)}_${crypto.randomBytes(2).toString("hex")}`;
    const { error } = await supabase
      .from("profiles")
      .insert({ id: user.id, username, display_name: username });
    if (error) fail(`Could not create the profile: ${error.message}`);
  }

  const wanted = ["developer", opts.role];
  const { data: roleRows, error: rolesError } = await supabase
    .from("roles")
    .select("id, name")
    .in("name", wanted);
  if (rolesError) fail(`Could not read the roles table: ${rolesError.message}`);
  const missing = wanted.filter((name) => !roleRows?.some((r) => r.name === name));
  if (missing.length > 0) {
    fail(`Role(s) missing from the roles table: ${missing.join(", ")}. Run supabase/seed.sql first.`);
  }
  const { error: grantError } = await supabase.from("user_roles").upsert(
    roleRows!.map((r) => ({ user_id: user!.id, role_id: r.id })),
    { onConflict: "user_id,role_id", ignoreDuplicates: true }
  );
  if (grantError) fail(`Could not grant the role: ${grantError.message}`);

  const { data: finalRoles } = await supabase
    .from("user_roles")
    .select("roles(name)")
    .eq("user_id", user.id);
  const names = ((finalRoles ?? []) as Array<{ roles: { name?: string } | Array<{ name?: string }> | null }>)
    .map((r) => (Array.isArray(r.roles) ? r.roles[0]?.name : r.roles?.name))
    .filter(Boolean);
  return { username: username!, roles: names as string[] };
}

async function runLocal(opts: {
  email: string;
  username: string;
  role: AdminRole;
  resetPassword: boolean;
  getPassword: () => Promise<string>;
}) {
  const dataDir = path.resolve(process.cwd(), process.env.CONSINZO_DATA_DIR || ".data");
  const dbPath = path.join(dataDir, "consinzo-db.json");
  console.log(`Target: local development store ${dbPath}`);
  if (!fs.existsSync(dbPath)) {
    fail("The local store does not exist yet. Start the app once (pnpm dev) and open it, then run this again.");
  }
  const db = JSON.parse(fs.readFileSync(dbPath, "utf8")) as {
    users: Array<Record<string, unknown> & { id: string; email: string; username: string; roles: string[] }>;
  };
  let user = db.users.find((u) => u.email === opts.email);
  if (!user) {
    let username = opts.username;
    if (db.users.some((u) => u.username === username)) {
      username = `${username.slice(0, 27)}_${crypto.randomBytes(2).toString("hex")}`;
    }
    user = {
      id: crypto.randomUUID(),
      email: opts.email,
      username,
      displayName: username,
      bio: "",
      githubUrl: "",
      websiteUrl: "",
      passwordHash: hashPassword(await opts.getPassword()),
      authProvider: "password",
      roles: ["developer"],
      totalPoints: 0,
      challengesCompleted: 0,
      securityMissionsCompleted: 0,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    console.log("Account created.");
  } else if (opts.resetPassword) {
    user.passwordHash = hashPassword(await opts.getPassword());
    console.log("Account already existed. Password reset.");
  } else {
    console.log("Account already existed. Password left unchanged (use --reset-password to change it).");
  }
  user.roles = [...new Set([...user.roles, "developer", opts.role])];
  const tmp = `${dbPath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, dbPath);
  return { username: user.username, roles: user.roles };
}

async function main() {
  loadLocalEnvFiles();
  const args = parseArgs(process.argv.slice(2));
  if (args.help || typeof args.email !== "string") {
    console.log(
      "Usage: pnpm admin:create --email <email> [--username <name>] [--role super_admin|platform_admin] [--reset-password]\n" +
        "Password: set ADMIN_PASSWORD in the environment, or type it when asked."
    );
    process.exit(args.help ? 0 : 1);
  }
  const email = args.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(`"${email}" is not an email address.`);
  const role = (typeof args.role === "string" ? args.role : "super_admin") as AdminRole;
  if (!ADMIN_ROLES.includes(role)) fail(`--role must be one of: ${ADMIN_ROLES.join(", ")}`);
  const username = (typeof args.username === "string" ? args.username : usernameFromEmail(email)).toLowerCase();
  if (!/^[a-z0-9_-]{3,32}$/.test(username)) {
    fail("--username must be 3 to 32 characters: letters, digits, underscore or hyphen.");
  }

  let cachedPassword: string | null = null;
  const getPassword = async () => {
    if (cachedPassword === null) {
      cachedPassword = process.env.ADMIN_PASSWORD ?? (await askHidden(`Password for ${email}: `));
      if (cachedPassword.length < 8 || cachedPassword.length > 128) {
        fail("The password must be 8 to 128 characters long.");
      }
    }
    return cachedPassword;
  };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const supabaseReady =
    Boolean(url) && !url.includes("your-project-ref") && Boolean(serviceKey) && !serviceKey.includes("your-supabase");
  const resetPassword = args["reset-password"] === true;

  const result = supabaseReady
    ? await runSupabase({ url, serviceKey, email, username, role, resetPassword, getPassword })
    : await runLocal({ email, username, role, resetPassword, getPassword });

  console.log(`\nDone. ${email} (@${result.username}) has roles: ${result.roles.join(", ")}`);
  console.log("Sign in at /auth with this email and password, then open /admin.");
}

main().catch((err) => fail((err as Error).message));
