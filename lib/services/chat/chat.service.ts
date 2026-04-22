import { env } from "@/lib/config/env";

import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts'
import { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";
import {StringOutputParser} from '@langchain/core/output_parsers'

import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { AIMessage, HumanMessage } from "langchain";
import { RunnableSequence } from "@langchain/core/runnables";

export async function chatService(
    body: ChatBodyType
): Promise<ChatResponseType> {

    const { GEMINI_API_KEY, CHAT_LLM_MODEL } = env;

    console.log("include_document_context", Boolean(body.isContextSelected));

    const history = body.messageHistory.map((msg) => {
        if (msg.role === "user") return new HumanMessage(msg.content);
        return new AIMessage(msg.content);
    });

    const prompt = ChatPromptTemplate.fromMessages([
        ['system','You are a simple assistant helping the human with a short brief answers to its every question'],
        new MessagesPlaceholder('chat_history'),
        ['human','{input}']
    ])

    const llm = new ChatGoogleGenerativeAI({
        model: CHAT_LLM_MODEL,
        apiKey: GEMINI_API_KEY
    })

    const stringOutputParser = new StringOutputParser();

    const chain = RunnableSequence.from([
        prompt,
        llm,
        stringOutputParser
    ])

    const response = await chain.invoke({
        chat_history: history,
        input: body.currentMessage
    })

    return {
        agentMessage: response,
    };
}
