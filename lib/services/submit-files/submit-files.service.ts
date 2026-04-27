import type { IngestionDoc } from "@/modules/ingestion/ingestion.type";

import { firestore } from "@/lib/config/firebase/firebase";
import { FIREBASE_COLLECTIONS } from "@/lib/config/firebase/constants";
import {
  extractFileName,
  extractFileSize,
  extractFileType,
  isFileLike,
  SubmitFilesValidationError,
  validateKnowledgeBaseFile,
} from "@/lib/utils/submit-files/submit-files.util";

import type { JobStatus, JobStep } from "@/modules/ingestion/ingestion.type";
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { env } from "@/lib/config/env";
import { PineconeIndex } from "@/lib/config/pinecone/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { Document } from "@langchain/core/documents";

const knowledgeBaseCollection = firestore.collection(
  FIREBASE_COLLECTIONS.KNOWLEDGE_BASE_JOBS
);
const MOCK_DELAY_MS = 5000;

const CHUNKING_PROCESSING_STATUS: JobStatus = "CHUNKING_PROCESSING";
const CHUNKING_SUCCESS_STATUS: JobStatus = "CHUNKING_SUCCESS";
const EMBEDDING_PROCESSING_STATUS: JobStatus = "EMBEDDING_PROCESSING";
const EMBEDDING_SUCCESS_STATUS: JobStatus = "EMBEDDING_SUCCESS";
const VECTOR_STORE_PROCESSING_STATUS: JobStatus = "VECTOR_STORE_PROCESSING";
const VECTOR_STORE_SUCCESS_STATUS: JobStatus = "VECTOR_STORE_SUCCESS";

type FirestoreTimestampLike = {
  toDate: () => Date;
};

type ChunkRecord = {
  id: string;
  text: string;
  metadata: Record<string, unknown>;
};

type EmbeddedChunkRecord = ChunkRecord & {
  embedding: number[];
};

type FirestoreJobRecord = Omit<IngestionDoc, "createdAt" | "updatedAt"> & {
  createdAt: Date;
  updatedAt: Date;
};

type KnowledgeBaseJobPatch = Partial<
  Pick<IngestionDoc, "status" | "currentStep" | "progress" | "error">
> & {
  updatedAt: Date;
};

type PdfTextItem = {
  str?: string;
};

function getRandomId(): string {
  if (
    typeof crypto !== "undefined" &&
    "randomUUID" in crypto &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }

  if (value && typeof value === "object" && "toDate" in value) {
    const maybeTimestamp = value as FirestoreTimestampLike;
    return maybeTimestamp.toDate();
  }

  return new Date();
}

function toJobStepProgress(step: JobStep, isFinal = false): number {
  if (isFinal) return 100;

  switch (step) {
    case "UPLOAD":
      return 10;
    case "CHUNKING":
      return 35;
    case "EMBEDDING":
      return 65;
    case "VECTOR_STORE":
      return 90;
    default:
      return 0;
  }
}

function getFileExtension(fileName: string): string {
  const lastDotIndex = fileName.lastIndexOf(".");
  return lastDotIndex >= 0 ? fileName.slice(lastDotIndex).toLowerCase() : "";
}

async function fileToBuffer(file: unknown): Promise<Buffer | null> {
  if (typeof file === "string") {
    return Buffer.from(file, "utf8");
  }

  if (!file || typeof file !== "object") {
    return null;
  }

  const maybeContent = (file as { content?: unknown }).content;
  if (typeof maybeContent === "string") {
    return Buffer.from(maybeContent, "utf8");
  }

  const maybeArrayBuffer = (file as { arrayBuffer?: unknown }).arrayBuffer;
  if (typeof maybeArrayBuffer === "function") {
    try {
      const arrayBuffer = await (maybeArrayBuffer as () => Promise<ArrayBuffer>).call(
        file
      );
      return Buffer.from(arrayBuffer);
    } catch {
      return null;
    }
  }

  return null;
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value ?? "";
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdfDocument = await pdfjs.getDocument({ data: new Uint8Array(buffer) })
    .promise;

  try {
    const pageTexts = await Promise.all(
      Array.from({ length: pdfDocument.numPages }, async (_, index) => {
        const page = await pdfDocument.getPage(index + 1);
        const textContent = await page.getTextContent();
        return textContent.items
          .map((item) => (item as PdfTextItem).str ?? "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();
      })
    );

    return pageTexts.filter(Boolean).join("\n\n");
  } finally {
    await pdfDocument.destroy();
  }
}

async function extractXlsxText(buffer: Buffer): Promise<string> {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheets = workbook.SheetNames.map((sheetName) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      blankrows: false,
      raw: false,
    });
    const body = rows
      .map((row) =>
        row
          .map((cell) => (cell == null ? "" : String(cell).trim()))
          .filter(Boolean)
          .join("\t")
      )
      .filter(Boolean)
      .join("\n");

    return body ? `${sheetName}\n${body}` : sheetName;
  });

  return sheets.filter(Boolean).join("\n\n");
}

async function extractFileText(file: unknown): Promise<string> {
  if (typeof file === "string") {
    return file;
  }

  if (!file || typeof file !== "object") {
    return "";
  }

  const maybeContent = (file as { content?: unknown }).content;
  if (typeof maybeContent === "string") {
    return maybeContent;
  }

  const fileName = extractFileName(file) ?? "";
  const fileType = extractFileType(file) ?? "";
  const extension = getFileExtension(fileName);
  const buffer = await fileToBuffer(file);

  if (!buffer) {
    return "";
  }

  if (fileType === "application/pdf" || extension === ".pdf") {
    return extractPdfText(buffer);
  }

  if (
    fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    extension === ".docx"
  ) {
    return extractDocxText(buffer);
  }

  if (
    fileType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
    extension === ".xlsx"
  ) {
    return extractXlsxText(buffer);
  }

  if (fileType.startsWith("text/") || extension === ".txt" || extension === ".md") {
    return buffer.toString("utf8");
  }

  throw new SubmitFilesValidationError("Unsupported file type for text extraction", {
    fileName,
    mimeType: fileType || null,
    supportedExtensions: [".pdf", ".docx", ".xlsx", ".txt", ".md"],
  });
}

function buildInitialJob(file: unknown, uploadId: string): FirestoreJobRecord {
  const fileName = extractFileName(file) ?? "uploaded-file";
  const fileSize = extractFileSize(file);
  const mimeType = extractFileType(file) ?? "application/octet-stream";
  const now = new Date();

  return {
    id: uploadId,
    status: "UPLOAD_SUCCESS",
    currentStep: "UPLOAD",
    progress: toJobStepProgress("UPLOAD"),
    error: null,
    meta: {
      fileName,
      fileSize,
      mimeType,
    },
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeJobDocument(
  uploadId: string,
  data: Record<string, unknown>
): IngestionDoc {
  return {
    id: typeof data.id === "string" && data.id.trim() ? data.id : uploadId,
    status: data.status as IngestionDoc["status"],
    currentStep: data.currentStep as IngestionDoc["currentStep"],
    progress: typeof data.progress === "number" ? data.progress : 0,
    error:
      typeof data.error === "string" || data.error === null
        ? data.error
        : null,
    meta: {
      fileName:
        typeof data.meta === "object" &&
          data.meta !== null &&
          typeof (data.meta as { fileName?: unknown }).fileName === "string"
          ? ((data.meta as { fileName: string }).fileName as string)
          : "uploaded-file",
      fileSize:
        typeof data.meta === "object" &&
          data.meta !== null &&
          typeof (data.meta as { fileSize?: unknown }).fileSize === "number"
          ? ((data.meta as { fileSize: number }).fileSize as number)
          : 0,
      mimeType:
        typeof data.meta === "object" &&
          data.meta !== null &&
          typeof (data.meta as { mimeType?: unknown }).mimeType === "string"
          ? ((data.meta as { mimeType: string }).mimeType as string)
          : "application/octet-stream",
    },
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

async function updateKnowledgeBaseJob(
  uploadId: string,
  patch: KnowledgeBaseJobPatch
): Promise<void> {
  await knowledgeBaseCollection.doc(uploadId).update(patch);
}

function splitTextIntoChunks(text: string, maxChars = 1200): string[] {
  const normalizedText = text
    .replace(/\r\n/g, "\n")
    .replace(/\u00A0/g, " ")
    .trim();

  if (!normalizedText) {
    return [];
  }

  const paragraphs = normalizedText.split(/\n{2,}/);
  const chunks: string[] = [];
  let currentChunk = "";

  const pushCurrentChunk = (): void => {
    const trimmedChunk = currentChunk.trim();
    if (trimmedChunk) {
      chunks.push(trimmedChunk);
    }
    currentChunk = "";
  };

  const appendSegment = (segment: string): void => {
    const trimmedSegment = segment.trim();
    if (!trimmedSegment) {
      return;
    }

    const candidateChunk = currentChunk
      ? `${currentChunk}\n\n${trimmedSegment}`
      : trimmedSegment;

    if (candidateChunk.length <= maxChars) {
      currentChunk = candidateChunk;
      return;
    }

    if (trimmedSegment.length > maxChars) {
      pushCurrentChunk();

      for (let index = 0; index < trimmedSegment.length; index += maxChars) {
        chunks.push(trimmedSegment.slice(index, index + maxChars).trim());
      }

      return;
    }

    pushCurrentChunk();
    currentChunk = trimmedSegment;
  };

  for (const paragraph of paragraphs) {
    appendSegment(paragraph);
  }

  pushCurrentChunk();

  return chunks;
}

async function chunkDB(
  uploadId: string,
  file: unknown = null
): Promise<ChunkRecord[]> {
  await updateKnowledgeBaseJob(uploadId, {
    status: CHUNKING_PROCESSING_STATUS,
    currentStep: "CHUNKING",
    progress: 35,
    updatedAt: new Date(),
  });

  const fileName = extractFileName(file) ?? "uploaded-file";
  const fileSize = extractFileSize(file);
  const mimeType = extractFileType(file) ?? "application/octet-stream";
  const fileText = await extractFileText(file);
  const chunkTexts = splitTextIntoChunks(fileText);

  await updateKnowledgeBaseJob(uploadId, {
    status: CHUNKING_SUCCESS_STATUS,
    currentStep: "CHUNKING",
    progress: 40,
    updatedAt: new Date(),
  });

  return chunkTexts.map((text, index) => ({
    id: `${uploadId}-chunk-${index + 1}`,
    text,
    metadata: {
      uploadId,
      fileName,
      fileSize,
      mimeType,
      chunkIndex: index + 1,
      chunkCount: chunkTexts.length,
      charLength: text.length,
    },
  }));
}

async function embedDB(
  uploadId: string,
  chunks: ChunkRecord[] = []
): Promise<EmbeddedChunkRecord[]> {
  await updateKnowledgeBaseJob(uploadId, {
    status: EMBEDDING_PROCESSING_STATUS,
    currentStep: "EMBEDDING",
    progress: 60,
    updatedAt: new Date(),
  });

  if (chunks.length === 0) {
    await updateKnowledgeBaseJob(uploadId, {
      status: EMBEDDING_SUCCESS_STATUS,
      currentStep: "EMBEDDING",
      progress: 75,
      updatedAt: new Date(),
    });

    return [];
  }

  const embeddingLLM = new GoogleGenerativeAIEmbeddings({
    model: env.EMBEDDING_MODEL,
    apiKey: env.GEMINI_API_KEY,
  });

  const pinecone = new Pinecone({
    apiKey: env.PINECONE_API_KEY || ''
  });

  const pineconeIndex = pinecone.index(PineconeIndex);

  for (let i = 0; i < chunks.length; i = i + 100) {
    const batch = chunks.slice(i, i + 100);
    const documents = batch.map(
      (chunk) =>
        new Document({
          id: chunk.id,
          pageContent: chunk.text,
          metadata: chunk.metadata as Record<string, any>,
        })
    );

    if (i > 0) {
      await new Promise(resolve => setTimeout(resolve, 90000));
    }

    await PineconeStore.fromDocuments(documents, embeddingLLM, { pineconeIndex });

  }


  await updateKnowledgeBaseJob(uploadId, {
    status: EMBEDDING_SUCCESS_STATUS,
    currentStep: "EMBEDDING",
    progress: 75,
    updatedAt: new Date(),
  });

  return [];
}

async function vectorStoreDB(
  uploadId: string,
  vectors: EmbeddedChunkRecord[] = []
): Promise<void> {
  await updateKnowledgeBaseJob(uploadId, {
    status: VECTOR_STORE_PROCESSING_STATUS,
    currentStep: "VECTOR_STORE",
    progress: 90,
    updatedAt: new Date(),
  });

  await sleep(MOCK_DELAY_MS);

  // TODO: persist `vectors` into the vector store here.
  void vectors;

  await updateKnowledgeBaseJob(uploadId, {
    status: VECTOR_STORE_SUCCESS_STATUS,
    currentStep: "VECTOR_STORE",
    progress: 100,
    updatedAt: new Date(),
  });
}

async function runMockKnowledgeBaseWorkflow(
  uploadId: string,
  file: unknown = null
): Promise<void> {
  try {
    const chunks = await chunkDB(uploadId, file);
    console.log("TOTAL NUMBER OF CHUNKS ---------", chunks?.length)

    const vectors = await embedDB(uploadId, chunks);

    await vectorStoreDB(uploadId, []);
  } catch (error) {
    await updateKnowledgeBaseJob(uploadId, {
      status: "FAILED",
      error: error instanceof Error ? error.message : "Knowledge base job failed",
      updatedAt: new Date(),
    });
    throw error;
  }
}

export async function submitFilesService(file: unknown): Promise<IngestionDoc> {
  validateKnowledgeBaseFile(file);

  if (!isFileLike(file) && typeof file !== "object") {
    throw new SubmitFilesValidationError("Unsupported file payload", {
      expected: "multipart/form-data file or JSON metadata object",
    });
  }

  const uploadId = getRandomId();
  const initialJob = buildInitialJob(file, uploadId);

  // TODO: this document record is the job entry that later processing steps should keep updating.
  await knowledgeBaseCollection.doc(uploadId).set(initialJob);

  // TODO: replace this background mock workflow with your real ingestion pipeline or a worker/queue.
  void runMockKnowledgeBaseWorkflow(uploadId, file).catch((error) => {
    console.error("Knowledge base workflow failed", {
      uploadId,
      error,
    });
  });

  return initialJob;
}

export async function getKnowledgeBaseJobService(
  uploadId: string
): Promise<IngestionDoc | null> {
  const snapshot = await knowledgeBaseCollection.doc(uploadId).get();

  if (!snapshot.exists) {
    return null;
  }

  return normalizeJobDocument(uploadId, snapshot.data() as Record<string, unknown>);
}
