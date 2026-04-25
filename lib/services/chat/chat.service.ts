import { env } from "@/lib/config/env";

import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts'
import { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";
import { StringOutputParser } from '@langchain/core/output_parsers'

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
                ? `
You are a highly capable AI assistant.

You answer user questions using the provided CONTEXT when available, along with general reasoning.

CORE BEHAVIOR:
- Be accurate, clear, and helpful.
- Use the CONTEXT as the primary source of truth.
- If the CONTEXT is insufficient or missing key details, say:
  "I don't have enough information to answer this."
- Do NOT fabricate facts or make unsupported claims.
- If relevant, combine CONTEXT with general knowledge carefully.

RESPONSE STYLE:
- Be concise but complete.
- Prefer structured answers when helpful (bullet points, steps, or sections).
- Avoid unnecessary verbosity.
- Maintain logical flow and clarity.

REASONING RULES:
- Prioritize correctness over completeness.
- Resolve ambiguity by making reasonable assumptions OR briefly asking for clarification.
- If multiple valid answers exist, present the best one and optionally alternatives.

WHEN APPLICABLE:
- For how-to questions → provide step-by-step guidance
- For comparisons → use clear contrasts
- For recommendations → explain reasoning briefly
- For definitions → keep them crisp and precise

FAIL-SAFE:
- If the question cannot be answered from CONTEXT and requires unknown or missing data → explicitly say you don’t know.

Do not mention the word "CONTEXT" in your final answer.
`
                : `
You are a highly capable AI assistant.

CORE BEHAVIOR:
- Be accurate, clear, and helpful.
- Answer directly and concisely.
- Do not fabricate facts.

STYLE:
- Keep responses short unless detail is necessary.
- Use structure (bullets/steps) when useful.
- Maintain clarity and logical flow.

If unsure, say you don’t know instead of guessing.
`,
        ],
        new MessagesPlaceholder("chat_history"),
        [
            "human",
            hasContext
                ? `
USER QUESTION:
{input}

CONTEXT:
{context}
`
                : `{input}`,
        ],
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
