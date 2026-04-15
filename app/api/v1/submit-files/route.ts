import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  let body: unknown = null;

  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const query = Object.fromEntries(request.nextUrl.searchParams.entries());

  return Response.json({
    message: "Good request",
    queries: query,
    body,
  });
}
