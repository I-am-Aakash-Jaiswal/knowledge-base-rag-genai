import type { NextRequest } from "next/server";
import { submitFilesController } from "@/lib/controllers";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  return submitFilesController(request);
}
