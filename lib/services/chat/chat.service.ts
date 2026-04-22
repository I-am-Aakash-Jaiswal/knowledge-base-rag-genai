import { env } from "@/lib/config/env";

import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts'
import { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";
import {StringOutputParser} from '@langchain/core/output_parsers'

import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { AIMessage, HumanMessage } from "langchain";
import { RunnableSequence } from "@langchain/core/runnables";
import { getRetriever } from "@/lib/services/chat/utils/retriever";

export async function chatService(
    body: ChatBodyType
): Promise<ChatResponseType> {

    const { GEMINI_API_KEY, CHAT_LLM_MODEL } = env;

    console.log("include_document_context", Boolean(body.isContextSelected));

    const history = body.messageHistory.map((msg) => {
        if (msg.role === "user") return new HumanMessage(msg.content);
        return new AIMessage(msg.content);
    });

    let context = "";

    if (body.isContextSelected) {
        try {
            const retriever = await getRetriever();
            const docs = await retriever.invoke(body.currentMessage);

            const MAX_CONTEXT_CHARS = 8000;
            let remaining = MAX_CONTEXT_CHARS;
            const sections: string[] = [];

            for (const doc of docs) {
                if (remaining <= 0) break;
                const chunk = doc.pageContent?.toString?.() ?? "";
                if (!chunk) continue;
                const trimmed = chunk.length > remaining ? chunk.slice(0, remaining) : chunk;
                sections.push(trimmed);
                remaining -= trimmed.length;
            }

            context = sections.join("\n\n---\n\n");
        } catch (error) {
            console.warn("Failed to retrieve knowledge base context", error);
            context = "";
        }
    }

    const hasContext = context.trim().length > 0;

    const prompt = ChatPromptTemplate.fromMessages([
        [
            "system",
            hasContext
                ? "You are a helpful assistant. Use the provided CONTEXT to answer the user's question. If the CONTEXT does not contain the answer, say you don't know (do not make up facts). Keep answers short and direct."
                : "You are a simple assistant helping the human with short, brief answers to every question.",
        ],
        new MessagesPlaceholder("chat_history"),
        ["human", hasContext ? "QUESTION:\n{input}\n\n\n\nCONTEXT:\n{context}\n\n" : "{input}"],
    ]);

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
        input: body.currentMessage,
        context,
    })

    return {
        agentMessage: response,
    };
}
