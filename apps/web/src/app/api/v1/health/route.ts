import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/company-adapter";
import { getServerEnv } from "@/lib/env";
import { compilePoolStats, detectFoundryToolchain } from "@consinzo/runner-evm";

export async function GET() {
  const env = getServerEnv();
  const [toolchain, dbHealth] = await Promise.all([
    detectFoundryToolchain(),
    checkDatabaseHealth(),
  ]);
  return NextResponse.json({
    status: dbHealth.status === "ok" ? "ok" : "degraded",
    service: "consinzo-web",
    authMode: env.isSupabaseConfigured ? "supabase" : "local-dev-signed-cookie",
    database: {
      mode: dbHealth.mode,
      status: dbHealth.status,
      tablesChecked: dbHealth.tablesChecked,
      tablesOk: dbHealth.tablesOk,
      ...(typeof dbHealth.rateLimitRpcOk === "boolean"
        ? { rateLimitRpcOk: dbHealth.rateLimitRpcOk }
        : {}),
      // Names what is missing so a failed or skipped migration is visible from outside.
      ...(dbHealth.missingOrUnavailable.length > 0
        ? { missingTables: dbHealth.missingOrUnavailable }
        : {}),
      ...(dbHealth.pendingSchema && dbHealth.pendingSchema.length > 0
        ? { pendingSchema: dbHealth.pendingSchema }
        : {}),
    },
    execution: {
      localEvmRunner: env.enableLocalEvmRunner,
      compileWorkers: compilePoolStats(),
      localNearRunner: true,
      remoteActionsEval: env.enableRemoteActionsEval,
      nativeForgeAvailable: toolchain.forgeAvailable,
      bundledSolcVersion: "0.8.28",
      nearTypeScriptVersion: "5.9.3",
      activeEcosystems: ["ethereum-evm", "near"],
    },
    timestamp: new Date().toISOString(),
  });
}
