import type { NextRequest } from "next/server";

import { testLlmService } from "@/lib/services/test-llm/test-llm.service";
import { errorResponse, successResponse } from "@/lib/utils/api/apiResponse.util";
import type { TestLlmResponseType } from "@/types/api/test-llm.type";
import type { ApiResponse } from "@/types/api.wrapper.type";

export async function testLlmController(
  request: NextRequest
): Promise<Response> {
  try {
    const formData = await request.formData();
    const productImageUrl = formData.get("productImageUrl");
    const fullBodyImage = formData.get("fullBodyImage");

    if (typeof productImageUrl !== "string" || productImageUrl.trim().length === 0) {
      return Response.json(errorResponse("Product image URL is required."), {
        status: 400,
      });
    }

    if (!(fullBodyImage instanceof File)) {
      return Response.json(errorResponse("Full body image is required."), {
        status: 400,
      });
    }

    const result = await testLlmService({
      productImageUrl: productImageUrl.trim(),
      fullBodyImage,
    });

    const response: ApiResponse<TestLlmResponseType> = successResponse(result);

    return Response.json(response);
  } catch (error) {
    console.error("testLlmController failed:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Unknown test LLM error";

    return Response.json(errorResponse(`Test LLM request failed: ${errorMessage}`), {
      status: 500,
    });
  }
}
