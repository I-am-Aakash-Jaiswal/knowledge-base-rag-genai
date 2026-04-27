import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { VectorStoreRetriever } from "@langchain/core/vectorstores";
import { env } from "@/lib/config/env";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { PineconeIndex } from "@/lib/config/pinecone/pinecone";


export async function createRetriever(): Promise<VectorStoreRetriever> {
  const embeddingLLM = new GoogleGenerativeAIEmbeddings({
    apiKey: env.GEMINI_API_KEY,
    model: env.EMBEDDING_MODEL,
  });

  const pinecone = new Pinecone({
    apiKey: env.PINECONE_API_KEY,
  });

  const pineconeIndex = pinecone.index(PineconeIndex);

  const vectorStore = await PineconeStore.fromExistingIndex(embeddingLLM, {
    pineconeIndex,
  });

  return vectorStore.asRetriever();
}

let cachedRetriever: Promise<VectorStoreRetriever> | null = null;

export function getRetriever(): Promise<VectorStoreRetriever> {
  cachedRetriever ??= createRetriever();
  return cachedRetriever;
}
