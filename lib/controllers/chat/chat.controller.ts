import type { NextRequest } from "next/server";
import { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";
import { ApiResponse } from "@/types/api.wrapper.type";
import { errorResponse, successResponse } from "@/lib/utils/api/apiResponse.util";
import { chatService } from "@/lib/services";

export async function chatController(
    request: NextRequest
): Promise<Response> {
    try {
        const body: ChatBodyType = await request.json();

        const result = await chatService(body);

        const response: ApiResponse<ChatResponseType> =
            successResponse(result);

        return Response.json(response);
    } catch (error) {
        return Response.json(
            errorResponse("Chat failed", error),
            { status: 500 }
        );
    }
}