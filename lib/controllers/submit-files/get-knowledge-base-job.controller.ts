import type { NextRequest } from "next/server";

import type { ApiResponse } from "@/types/api.wrapper.type";

import { errorResponse, successResponse } from "@/lib/utils/api/apiResponse.util";
import { getKnowledgeBaseJobService } from "@/lib/services";

type RouteContext = {
  params: Promise<{
    uploadId: string;
  }>;
};

export async function getKnowledgeBaseJobController(
  _request: NextRequest,
  context: RouteContext
): Promise<Response> {
  const { uploadId } = await context.params;

  if (!uploadId) {
    return Response.json(errorResponse("Missing upload id"), { status: 400 });
  }

  const job = await getKnowledgeBaseJobService(uploadId);

  if (!job) {
    return Response.json(errorResponse("Knowledge base job not found"), {
      status: 404,
    });
  }

  const response: ApiResponse<typeof job> = successResponse(job);

  return Response.json(response);
}
