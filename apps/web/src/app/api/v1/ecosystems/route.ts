import { NextResponse } from "next/server";
import {
  CAPABILITY_MATRIX,
  DISCOVERY_ECOSYSTEM_REGISTRY,
  ECOSYSTEM_REGISTRY,
  LANGUAGE_REGISTRY,
  SUPPORT_LEVEL_LABELS,
} from "@consinzo/ecosystem-registry";

export async function GET() {
  return NextResponse.json({
    ecosystems: ECOSYSTEM_REGISTRY,
    discoveryNetworks: DISCOVERY_ECOSYSTEM_REGISTRY,
    languages: LANGUAGE_REGISTRY,
    capabilityMatrix: CAPABILITY_MATRIX,
    supportLevels: SUPPORT_LEVEL_LABELS,
  });
}
