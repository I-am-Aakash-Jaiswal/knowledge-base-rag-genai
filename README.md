# 🧠 Context-Grounded RAG Pipeline for Conversational AI

# This project is live on : [text](https://contextual-rag-genai.vercel.app/)

A production-style **Retrieval-Augmented Generation (RAG)** system built with **LangChain + Next.js (monorepo)** that demonstrates:

> ⚡ LLMs can answer questions they were never trained on — when grounded with the right knowledge base.

---

## 🚀 Overview

This project is **not a generic chatbot**.

It is designed to showcase:
- Advanced RAG architecture
- High-quality document chunking & retrieval
- Strong context grounding
- A custom knowledge base with proprietary concepts

---

## 🏗️ Architecture

### 🔹 Core Flow

1. **Document Upload**
   - Files are parsed and normalized
   - Split into semantic chunks (~1200 chars)

2. **Embedding**
   - Each chunk is converted into vector embeddings

3. **Storage**
   - Stored in Pinecone vector database

4. **Retrieval**
   - Relevant chunks are fetched based on query

5. **Generation**
   - Context + query → passed to LLM for grounded response

---

## ✨ Key Features

- 📄 Paragraph-aware chunking (better semantic preservation)
- 🧩 Metadata-rich chunks (fileName, index, size, type)
- 🔍 High-precision retrieval
- 🧠 Context-grounded responses (reduces hallucination)
- 🏢 Custom knowledge base (proprietary concepts)

---

## 📦 Tech Stack

- Frontend / Backend: Next.js
- LLM Orchestration: LangChain
- LLM Provider: Gemini
- Vector DB: Pinecone
- Storage / Auth: Firebase

---

## ⚙️ Environment Setup

Create a `.env.local` file in the root of your project:

```env
# LLMs
GEMINI_API_KEY=
CHAT_LLM_MODEL=gemini-2.5-flash
EMBEDDING_MODEL=gemini-embedding-001

# Pinecone
PINECONE_API_KEY=

# Firebase
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
