import type { NextRequest } from "next/server";

import { getKnowledgeBaseJobController } from "@/lib/controllers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ uploadId: string }> }
) {
  return getKnowledgeBaseJobController(request, context);
}
