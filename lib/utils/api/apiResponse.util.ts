import { ApiResponse } from "@/types/api.wrapper.type";

export function successResponse<T>(
  data: T,
  message?: string
): ApiResponse<T> {
  return {
    success: true,
    message,
    data,
  };
}

export function errorResponse(
  message: string,
  details?: unknown
): ApiResponse {
  return {
    success: false,
    message,
    error: {
      details,
    },
  };
}