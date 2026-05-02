import { testLlmController } from "@/lib/controllers";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  return testLlmController(request);
}
