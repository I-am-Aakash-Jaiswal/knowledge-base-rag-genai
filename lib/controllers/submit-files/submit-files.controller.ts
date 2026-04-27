import type { NextRequest } from "next/server";

import type {
  SubmitFilesBodyType,
  SubmitFilesResponseType,
} from "@/types/api/submit-files.type";
import type { ApiResponse } from "@/types/api.wrapper.type";

import { errorResponse, successResponse } from "@/lib/utils/api/apiResponse.util";
import { submitFilesService } from "@/lib/services";
import { SubmitFilesValidationError } from "@/lib/utils/submit-files/submit-files.util";

export async function submitFilesController(
  request: NextRequest
): Promise<Response> {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let file: unknown = null;

    // Prefer multipart/form-data upload (browser FormData).
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      file = formData.get("file");
    } else {
      // Backwards-compatible JSON body support.
      let body: SubmitFilesBodyType | null = null;
      try {
        body = (await request.json()) as SubmitFilesBodyType;
      } catch {
        body = null;
      }
      file = body?.file ?? null;
    }

    if (!file) {
      return Response.json(errorResponse("Missing file"), { status: 400 });
    }

    const result = await submitFilesService(file);

    const response: ApiResponse<SubmitFilesResponseType> = successResponse(result);

    return Response.json(response);
  } catch (error) {
    if (error instanceof SubmitFilesValidationError) {
      return Response.json(errorResponse(error.message, error.details), {
        status: error.status,
      });
    }

    return Response.json(errorResponse("Submit files failed", error), {
      status: 500,
    });
  }
}
