import { NextResponse } from "next/server";
import { listSubscriptionPlans } from "@/lib/company-adapter";
import { handleApiError } from "@/lib/http";

export async function GET() {
  try {
    const plans = await listSubscriptionPlans();
    return NextResponse.json({ plans });
  } catch (err) {
    return handleApiError(err);
  }
}
