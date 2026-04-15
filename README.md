# Second Brain AI – Personal Knowledge Base (RAG System)

## Overview

Second Brain AI is a backend-focused Generative AI system designed to enable semantic querying over personal documents. It leverages Retrieval-Augmented Generation (RAG) to deliver context-aware, source-grounded responses.

Unlike traditional keyword-based search systems, this project emphasizes semantic understanding and contextual reasoning, allowing users to interact with their data more effectively.

---

## Core Features

### Document Ingestion

* Supports ingestion of PDF and text-based documents
* Performs text extraction and preprocessing
* Implements semantic chunking to optimize retrieval performance

### Contextual Querying (RAG)

* Converts user queries into embeddings
* Retrieves relevant document chunks using vector similarity
* Generates responses using LLMs with injected contextual data

### Source Attribution

* Provides traceable references to source documents
* Improves transparency and reliability of generated responses

### Conversational Memory

* Maintains short-term context across interactions
* Enables follow-up queries with improved coherence

---

## Architecture

The system follows a modular, backend-oriented design:

### Ingestion Pipeline

* Document parsing
* Text chunking
* Embedding generation
* Vector storage

### Retrieval Pipeline

* Query embedding
* Similarity search
* Context selection

### LLM Layer

* Prompt construction using retrieved context
* Response generation with grounding

---

## Tech Stack

* Frontend: Next.js (minimal interface)
* Backend: Node.js (via Next.js API routes)
* Language: TypeScript
* GenAI Framework: LangChain
* Vector Store:  Pinecone
* LLM Provider: Gemini APIs

---

## System Workflow

1. Documents are uploaded and parsed
2. Extracted text is segmented into semantic chunks
3. Each chunk is converted into vector embeddings
4. Embeddings are stored in a vector database
5. User queries are embedded and matched against stored vectors
6. Relevant context is retrieved
7. The LLM generates a response grounded in retrieved context, along with citations

---

## Key Engineering Decisions

### Chunking Strategy

Optimized chunk size and overlap to balance contextual completeness and retrieval precision

### Retrieval-Augmented Generation

Selected over fine-tuning to enable dynamic knowledge updates and scalability

### Modular Design

Clear separation between ingestion, retrieval, and generation layers to improve maintainability and extensibility

### Backend-Centric Approach

Minimized frontend complexity to focus on system design, data pipelines, and GenAI integration

---

## Future Enhancements

* Re-ranking mechanisms for improved retrieval accuracy
* Streaming responses for better user experience
* Persistent long-term memory
* Multi-document reasoning capabilities
* Hybrid search combining semantic and keyword-based retrieval

---

## Key Learnings

* Practical implementation of RAG-based systems
* Trade-offs in chunking strategies and retrieval performance
* Prompt engineering for grounded and reliable responses
* Techniques for mitigating LLM hallucinations

---

## Project Significance

This project demonstrates the application of Generative AI in building production-oriented systems, with emphasis on:

* Backend system design
* Data processing pipelines
* Context-aware reasoning
* Scalable GenAI architecture

---

## Resume Summary

Built a backend-focused “Second Brain” system using Retrieval-Augmented Generation (RAG) to enable semantic querying over personal documents, incorporating conversational memory and source-grounded responses.
