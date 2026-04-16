import { env } from "@/lib/config/env";
import { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";

export async function chatService(
    body: ChatBodyType
): Promise<ChatResponseType> {
    const { GEMINI_API_KEY } = env;
    return {
        agentMessage: `Hey this is message from LLM for: ${body.currentMessage} with key: ${GEMINI_API_KEY}`,
    };
}