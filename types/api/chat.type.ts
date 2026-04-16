import { Message } from "../ui/chat.type"

export type ChatBodyType = {
    messageHistory: Message[],
    currentMessage: string
}

export type ChatResponseType = {
    agentMessage: string
}