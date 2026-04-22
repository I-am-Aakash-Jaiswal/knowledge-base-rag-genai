import { Message } from "../ui/chat.type"

export type ChatBodyType = {
    messageHistory: Message[],
    currentMessage: string,
    isContextSelected?: boolean
}

export type ChatResponseType = {
    agentMessage: string
}
