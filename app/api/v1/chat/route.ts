import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const query = Object.fromEntries(request.nextUrl.searchParams.entries());

  return Response.json({
    message: "Good request",
    queries: query,
  });
}
