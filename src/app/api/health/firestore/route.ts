import { NextResponse } from "next/server";
import { checkFirestoreHealth } from "@/lib/firebase/admin";
import { NO_STORE_HEADERS } from "@/lib/fyudee-stats/api-helpers";
import type { FirestoreHealthResponse } from "@/types/fyudee-stats";

export const dynamic = "force-dynamic";

/**
 * GET /api/health/firestore
 *
 * Reports Firebase Admin / Cloud Firestore readiness without exposing
 * service-account credentials or sensitive environment details.
 */
export async function GET(): Promise<NextResponse<FirestoreHealthResponse>> {
  const health = await checkFirestoreHealth();
  return NextResponse.json(health, {
    status: health.status === "operational" ? 200 : 503,
    headers: NO_STORE_HEADERS,
  });
}
